import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes, randomInt } from 'crypto';
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { PerfilUsuario } from '../usuarios/enums/perfil-usuario.enum';

const CODIGO_VALIDADE_MS = 10 * 60 * 1000;
const DIA_MS = 24 * 60 * 60 * 1000;
const DIAS_LEMBRADO_CLIENTE = 90;
const DIAS_LEMBRADO_EQUIPE = 7;
const MAX_TENTATIVAS = 5;
const CODIGO_INVALIDO = 'Código inválido ou expirado';

@Injectable()
export class CodigoLoginService {
  private readonly logger = new Logger(CodigoLoginService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  async dispositivoConhecido(
    usuarioId: number,
    token?: string,
  ): Promise<boolean> {
    if (!token) return false;
    const total = await this.prisma.dispositivoConfiavel.count({
      where: {
        usuarioId,
        tokenHash: this.hash(token),
        expiraEm: { gt: new Date() },
      },
    });
    return total > 0;
  }

  // Devolve o desafioId, que liga a tela do código a este pedido de login.
  async enviarCodigo(usuarioId: number, email: string): Promise<string> {
    const codigo = randomInt(0, 1_000_000).toString().padStart(6, '0');
    const desafioId = randomBytes(32).toString('hex');

    await this.prisma.codigoLogin.deleteMany({ where: { usuarioId } });
    await this.prisma.codigoLogin.create({
      data: {
        usuarioId,
        desafioId,
        codigoHash: this.hash(codigo),
        expiraEm: new Date(Date.now() + CODIGO_VALIDADE_MS),
      },
    });

    // Só fora de produção, para testar sem e-mail configurado.
    if (process.env.NODE_ENV !== 'production') {
      this.logger.log(`Código de login (teste): ${codigo}`);
    }

    await this.mailService.enviarEmail({
      to: email,
      subject: 'Seu código de acesso - Sensora',
      html: `<p>Seu código de acesso é <strong>${codigo}</strong>.</p><p>Ele vale por 10 minutos. Se não foi você, troque sua senha.</p>`,
    });
    return desafioId;
  }

  async confirmarCodigo(desafioId: string, codigo: string) {
    // Conta a tentativa antes de comparar, para pedidos simultâneos
    // não passarem do limite.
    const { count } = await this.prisma.codigoLogin.updateMany({
      where: {
        desafioId,
        expiraEm: { gt: new Date() },
        tentativas: { lt: MAX_TENTATIVAS },
      },
      data: { tentativas: { increment: 1 } },
    });
    const registro = count
      ? await this.prisma.codigoLogin.findUnique({
          where: { desafioId },
          include: { usuario: { select: { perfil: true } } },
        })
      : null;
    if (!registro || registro.codigoHash !== this.hash(codigo)) {
      throw new UnauthorizedException(CODIGO_INVALIDO);
    }

    // O código só pode ser usado uma vez.
    const apagado = await this.prisma.codigoLogin.deleteMany({
      where: { id: registro.id },
    });
    if (apagado.count === 0) {
      throw new UnauthorizedException(CODIGO_INVALIDO);
    }

    const dispositivoToken = randomBytes(32).toString('hex');
    const dias =
      registro.usuario.perfil === PerfilUsuario.CLIENTE
        ? DIAS_LEMBRADO_CLIENTE
        : DIAS_LEMBRADO_EQUIPE;
    await this.prisma.dispositivoConfiavel.create({
      data: {
        usuarioId: registro.usuarioId,
        tokenHash: this.hash(dispositivoToken),
        expiraEm: new Date(Date.now() + dias * DIA_MS),
      },
    });
    return { usuarioId: registro.usuarioId, dispositivoToken };
  }

  // Senha trocada: todos os aparelhos voltam a pedir o código.
  async esquecerDispositivos(usuarioId: number): Promise<void> {
    await this.prisma.dispositivoConfiavel.deleteMany({ where: { usuarioId } });
    await this.prisma.codigoLogin.deleteMany({ where: { usuarioId } });
  }

  private hash(valor: string): string {
    return createHash('sha256').update(valor).digest('hex');
  }
}
