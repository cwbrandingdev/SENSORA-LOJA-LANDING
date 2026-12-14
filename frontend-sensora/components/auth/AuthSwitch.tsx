"use client";

// Etapa 6.2 (correção — Auth Switch real) — porte fiel do componente
// "Auth Switch" de https://21st.dev/@appvibed01/components/auth-switch
// (código-fonte obtido via mcp__21st__get_component, id 9345), adaptado à
// identidade Sensora e integrado à autenticação real do projeto.
//
// Mecânica preservada do original (não é uma reinterpretação):
//   - os dois formulários (entrar/cadastro) ficam sempre montados no DOM,
//     sobrepostos na mesma célula de um CSS Grid (.authswitch-signin-signup),
//     e alternam via opacity/z-index — não por display:none nem por
//     desmontar/montar componentes;
//   - o wrapper dos formulários se desloca horizontalmente (left: 75% ↔ 25%)
//     com "transition: 1s 0.7s ease-in-out" (delay de 0.7s no desktop);
//   - os dois painéis de marca (esquerda/direita) ficam lado a lado o tempo
//     todo; o conteúdo de cada um desliza para fora/dentro via
//     translateX(±800px) com "transition-delay: 0.6s";
//   - o efeito de "cor varrendo a tela" é um pseudo-elemento ::before —
//     um círculo gigante que translada de um lado a outro (right: 48% ↔
//     52%, transform: translate(100%, -50%)) em 1.8s, criando a ilusão de
//     um painel colorido se movendo, sem ser de fato um retângulo animado;
//   - breakpoint próprio em 870px (empilha painéis/formulário) e 570px,
//     iguais ao original — não os breakpoints padrão do Tailwind.
// Único mecanismo trocado: o círculo era dimensionado em px fixos (2000px)
// para um card fixo de 900×550 no demo original; aqui o card também é um
// card fixo (não tela cheia) com dimensões semelhantes, então os mesmos
// valores em px do original se mantêm válidos sem reajuste de escala.
//
// O que foi adaptado (conteúdo/identidade, não a mecânica):
//   - cores: roxo/gradiente do demo → Navy (#02183d) / Orange (#c45a31);
//   - ícones de emoji (📧🔒👤) → lucide-react (Mail/Lock/User), já usado
//     no projeto (ex.: app/(site)/conta/seguranca/page.tsx);
//   - ícones de login social removidos por completo (Sensora não tem essa
//     infraestrutura no backend — não inventar funcionalidade inexistente);
//   - <input type="submit"> trocados por <button type="submit"> reais
//     para suportar estado de loading/disabled;
//   - textos dos painéis reescritos para a Sensora;
//   - labels em sr-only (acessibilidade) — o original não tinha nenhum;
//   - botão de mostrar/ocultar senha, link "Esqueci minha senha" e
//     mensagens de erro/sucesso adicionados (não existiam no original,
//     exigidos pelas regras funcionais do Sensora);
//   - `inert` no formulário inativo, para tirá-lo da árvore de acessibilidade
//     e da ordem de tabulação enquanto oculto (o original não tratava isso).
//
// Autenticação: schema Zod, chamadas a login()/register() (services/auth.ts),
// AuthContext, redirecionamento por perfil e tratamento de erro são
// idênticos à Etapa 6.2 original — só a casca visual mudou.
import { useState } from "react";
import { createPortal } from "react-dom";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { isAxiosError } from "axios";
import { Mail, Lock, User, Phone, Eye, EyeOff, X } from "lucide-react";
import {
  login,
  register as registerUser,
  verificarCodigo,
} from "@/services/auth";
import {
  getDispositivoToken,
  setDispositivoToken,
  setLembrar,
  setRefreshToken,
  setToken,
} from "@/lib/storage";
import { isDestinoInternoValido } from "@/lib/auth-redirect";
import { ROUTES } from "@/lib/routes";
import {
  formatarTelefone,
  normalizarTelefone,
  telefoneValido,
} from "@/lib/telefone";
import { getErrorMessage } from "@/lib/errors";
import { useAuth } from "@/context/AuthContext";
import { ToastProvider, useToast } from "@/context/ToastContext";
import { cn } from "@/lib/utils";
import Logo from "@/components/ui/Logo";
import { BackLink } from "@/components/conta/AccountPageHeader";

export type AuthMode = "login" | "register";

export default function AuthSwitch({ initialMode }: { initialMode: AuthMode }) {
  const [isSignUp, setIsSignUp] = useState(initialMode === "register");

  // Etapa (Toast de cadastro) — nem /login nem /register montam
  // ToastProvider hoje (são root layouts independentes, ver comentário no
  // topo do arquivo, e nenhum dos dois pertence ao grupo (site)/workspace-x
  // que já fazem isso). AuthSwitch é o único componente compartilhado pelas
  // duas rotas, então montar o provider aqui — em vez de duplicá-lo nos dois
  // layouts — cobre ambas com uma única mudança, sem tocar nos root layouts.
  return (
    <ToastProvider>
      <style>{AUTH_SWITCH_CSS}</style>
      <div className="authswitch-page">
        <div className={cn("authswitch-container", isSignUp && "sign-up-mode")}>
          <div className="authswitch-forms-container">
            <div className="authswitch-signin-signup">
              <SignInForm active={!isSignUp} />
              <SignUpForm
                active={isSignUp}
                onSuccess={() => setIsSignUp(false)}
                onSwitchToLogin={() => setIsSignUp(false)}
              />
            </div>
          </div>

          <div className="authswitch-panels-container">
            <div className="authswitch-panel authswitch-left-panel">
              <div className="authswitch-content">
                <Logo
                  variant="light"
                  showTagline={false}
                  className="authswitch-logo"
                />
                <h3>Novo por aqui?</h3>
                <p>
                  Junte-se à Sensora e descubra uma nova forma de viver o
                  SensoraHome.
                </p>
                <button
                  type="button"
                  className="authswitch-btn authswitch-btn-transparent "
                  onClick={() => setIsSignUp(true)}
                >
                  Criar conta
                </button>
              </div>
            </div>

            <div className="authswitch-panel authswitch-right-panel">
              <div className="authswitch-content">
                <Logo
                  variant="light"
                  showTagline={false}
                  className="authswitch-logo"
                />
                <h3>Já tem uma conta?</h3>
                <p>
                  Que bom te ver de novo. Entre para continuar sua experiência
                  Sensora.
                </p>
                <button
                  type="button"
                  className="authswitch-btn authswitch-btn-transparent"
                  onClick={() => setIsSignUp(false)}
                >
                  Entrar
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </ToastProvider>
  );
}

// ---------------------------------------------------------------------------
// Entrar — schema, submit e redirecionamento idênticos à Etapa 6.2 original.
// ---------------------------------------------------------------------------

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email é obrigatório")
    .email("Email inválido"),
  senha: z
    .string()
    .min(1, "Senha é obrigatória")
    .min(6, "A senha deve ter no mínimo 6 caracteres"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function SignInForm({ active }: { active: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login: markAuthenticated } = useAuth();
  const [serverError, setServerError] = useState("");
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  // Fora do formulário validado: não faz parte do que é enviado à API.
  const [lembrarDeMim, setLembrarDeMim] = useState(false);
  // Preenchido quando o backend pede o código enviado por e-mail.
  const [desafioId, setDesafioId] = useState("");
  const [codigo, setCodigo] = useState("");
  const [conferindo, setConferindo] = useState(false);
  const toast = useToast();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  });

  async function onSubmit(data: LoginFormValues) {
    setServerError("");

    try {
      const resposta = await login({
        ...data,
        dispositivoToken: getDispositivoToken(),
      });
      if ("desafioId" in resposta) {
        setCodigo("");
        setDesafioId(resposta.desafioId);
        return;
      }

      concluirEntrada(resposta.access_token, resposta.refresh_token);
    } catch (error) {
      tratarErroDeLogin(error, data.email);
    }
  }

  function concluirEntrada(accessToken: string, refreshToken: string) {
    // Antes do token: o cookie da sessão depende da escolha.
    setLembrar(lembrarDeMim);
    setToken(accessToken);
    setRefreshToken(refreshToken);
    markAuthenticated();

    // Task 7: se veio de um fluxo protegido (ex.: /loja/checkout), volta
    // exatamente para lá em vez da Landing Page — só quando o parâmetro é
    // um caminho interno de verdade (isDestinoInternoValido recusa URL
    // absoluta e "//host", que abririam um open redirect via ?redirect=).
    const redirectParam = searchParams.get("redirect");
    if (isDestinoInternoValido(redirectParam)) {
      router.push(redirectParam);
      return;
    }

    // Etapa (Redirecionamento pós-login) — sem ?redirect=, todo login
    // bem-sucedido vai direto para a Landing Page ("/"), independente do
    // perfil (CLIENTE, ADMIN, VENDEDOR ou qualquer outro autorizado pelo
    // sistema). Não existe mais decisão de rota por perfil aqui.
    router.push("/");
  }

  function tratarErroDeLogin(error: unknown, email: string) {
    // Confirmação obrigatória de e-mail — backend responde 403 com
    // code: "EMAIL_NAO_VERIFICADO" (ver AuthService.login,
    // backend-sensora) só depois de já validar a senha, então chegar
    // aqui já prova que o e-mail/senha digitados são os corretos. Redireciona
    // para a tela de confirmação em vez de mostrar "credenciais inválidas",
    // já preenchendo o e-mail para facilitar o reenvio.
    const codigoErro = isAxiosError(error)
      ? (error.response?.data as { code?: string } | undefined)?.code
      : undefined;
    if (
      isAxiosError(error) &&
      error.response?.status === 403 &&
      codigoErro === "EMAIL_NAO_VERIFICADO"
    ) {
      router.push(
        `${ROUTES.CONFIRM_EMAIL}?email=${encodeURIComponent(email)}`,
      );
      return;
    }

    if (isAxiosError(error) && error.response?.status === 401) {
      // Etapa (Toast de login) — credenciais inválidas passam a usar o
      // Toast de erro (canto inferior direito, mesmo ToastProvider já
      // montado por AuthSwitch para o cadastro) em vez da mensagem inline.
      // Qualquer outro erro (rede/servidor indisponível, abaixo) continua
      // inline via `serverError` — só este caso específico mudou.
      toast.error("Email ou senha inválidos.");
    } else {
      setServerError("Não foi possível conectar ao servidor.");
    }
  }

  async function confirmarCodigo(evento: React.FormEvent) {
    evento.preventDefault();
    setServerError("");
    setConferindo(true);
    try {
      const resposta = await verificarCodigo({ desafioId, codigo });
      setDispositivoToken(resposta.dispositivo_token);
      concluirEntrada(resposta.access_token, resposta.refresh_token);
    } catch (error) {
      setServerError(getErrorMessage(error, "Não foi possível conferir o código."));
    } finally {
      setConferindo(false);
    }
  }

  if (desafioId) {
    return (
      <form
        className="authswitch-form authswitch-sign-in-form"
        onSubmit={confirmarCodigo}
        inert={!active}
        aria-hidden={!active}
      >
        <h2 className="authswitch-title">Confirme o acesso</h2>
        <p className="authswitch-subtitle">
          Enviamos um código de 6 números para o seu e-mail.
        </p>

        <div className="authswitch-field">
          <label htmlFor="login-codigo" className="sr-only">
            Código
          </label>
          <div className="authswitch-input-field">
            <span className="authswitch-input-icon">
              <Lock className="h-[18px] w-[18px]" />
            </span>
            <input
              id="login-codigo"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="Código"
              maxLength={6}
              autoFocus
              value={codigo}
              onChange={(evento) => setCodigo(evento.target.value.replace(/\D/g, ""))}
            />
          </div>
        </div>

        {serverError && (
          <p role="alert" className="authswitch-alert">
            {serverError}
          </p>
        )}

        <button
          type="submit"
          className="authswitch-btn"
          disabled={conferindo || codigo.length !== 6}
        >
          {conferindo ? "Conferindo..." : "Confirmar"}
        </button>
        <button
          type="button"
          className="authswitch-back-link"
          onClick={() => {
            setDesafioId("");
            setServerError("");
          }}
        >
          Voltar e tentar de novo
        </button>
      </form>
    );
  }

  return (
    <form
      className="authswitch-form authswitch-sign-in-form"
      onSubmit={handleSubmit(onSubmit)}
      inert={!active}
      aria-hidden={!active}
    >
      <h2 className="authswitch-title">Entrar</h2>
      <p className="authswitch-subtitle">Bem-vindo de volta à Sensora.</p>

      <div className="authswitch-field">
        <label htmlFor="login-email" className="sr-only">
          Email
        </label>
        <div
          className={cn("authswitch-input-field", errors.email && "has-error")}
        >
          <span className="authswitch-input-icon">
            <Mail className="h-[18px] w-[18px]" />
          </span>
          <input
            id="login-email"
            type="email"
            placeholder="Email"
            autoComplete="email"
            tabIndex={active ? 0 : -1}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "login-email-error" : undefined}
            {...register("email")}
          />
        </div>
        {errors.email && (
          <p id="login-email-error" className="authswitch-field-error">
            {errors.email.message}
          </p>
        )}
      </div>

      <div className="authswitch-field">
        <label htmlFor="login-senha" className="sr-only">
          Senha
        </label>
        <div
          className={cn(
            "authswitch-input-field authswitch-input-field--has-toggle",
            errors.senha && "has-error",
          )}
        >
          <span className="authswitch-input-icon">
            <Lock className="h-[18px] w-[18px]" />
          </span>
          <input
            id="login-senha"
            type={senhaVisivel ? "text" : "password"}
            placeholder="Senha"
            autoComplete="current-password"
            tabIndex={active ? 0 : -1}
            aria-invalid={!!errors.senha}
            aria-describedby={errors.senha ? "login-senha-error" : undefined}
            {...register("senha")}
          />
          <button
            type="button"
            className="authswitch-toggle-visibility"
            tabIndex={active ? 0 : -1}
            onClick={() => setSenhaVisivel((v) => !v)}
            aria-label={senhaVisivel ? "Ocultar senha" : "Mostrar senha"}
          >
            {senhaVisivel ? (
              <EyeOff className="h-[18px] w-[18px]" />
            ) : (
              <Eye className="h-[18px] w-[18px]" />
            )}
          </button>
        </div>
        {errors.senha && (
          <p id="login-senha-error" className="authswitch-field-error">
            {errors.senha.message}
          </p>
        )}
      </div>

      <label className="authswitch-remember">
        <input
          type="checkbox"
          checked={lembrarDeMim}
          onChange={(evento) => setLembrarDeMim(evento.target.checked)}
          tabIndex={active ? 0 : -1}
        />
        Lembrar de mim
      </label>

      <div className="authswitch-forgot">
        <BackLink
          href="/"
          label="Voltar ao início"
          className="authswitch-back-link sm:md:ml-14"
        />
        <Link href={ROUTES.FORGOT_PASSWORD} tabIndex={active ? 0 : -1}>
          Esqueci minha senha
        </Link>
      </div>

      {serverError && (
        <p role="alert" className="authswitch-alert">
          {serverError}
        </p>
      )}

      <button
        type="submit"
        className="authswitch-btn"
        disabled={isSubmitting}
        tabIndex={active ? 0 : -1}
      >
        {isSubmitting ? (
          <>
            <span aria-hidden className="authswitch-spinner" />
            Entrando...
          </>
        ) : (
          "Entrar"
        )}
      </button>
    </form>
  );
}

// ---------------------------------------------------------------------------
// Cadastro — mesmo schema/campos/serviço de app/register/page.tsx original
// (nome, email, senha). Etapa 6.3 vai auditar e evoluir essas regras; aqui
// só o container/apresentação mudou.
// ---------------------------------------------------------------------------

// Erros de digitação conhecidos em domínios de e-mail → domínio provável.
// Lista explícita (sem "adivinhação" por semelhança): só sugere quando o
// erro é reconhecível com segurança. É um AVISO — nunca bloqueia o cadastro
// (ex.: ".co" existe e pode ser legítimo). A confirmação por e-mail continua
// sendo a validação definitiva.
const CORRECOES_DOMINIO: Record<string, string> = {
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.om": "gmail.com",
  "gmail.com.br": "gmail.com",
  "gmai.com": "gmail.com",
  "gmial.com": "gmail.com",
  "gmal.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gnail.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "hotmail.co": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "hotmial.com": "hotmail.com",
  "hotamil.com": "hotmail.com",
  "homail.com": "hotmail.com",
  "outlook.co": "outlook.com",
  "outlook.con": "outlook.com",
  "outlok.com": "outlook.com",
  "outllook.com": "outlook.com",
  "otlook.com": "outlook.com",
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yhoo.com": "yahoo.com",
  "icloud.co": "icloud.com",
  "iclod.com": "icloud.com",
  "icoud.com": "icloud.com",
};

function sugerirEmail(email: string): string | null {
  const [usuario, dominio, ...resto] = email.trim().toLowerCase().split("@");
  if (!usuario || !dominio || resto.length > 0) return null;
  const correto = CORRECOES_DOMINIO[dominio];
  return correto ? `${usuario}@${correto}` : null;
}

const registerSchema = z
  .object({
    nome: z.string().min(1, "Nome é obrigatório"),
    // .trim(): espaço sobrando nas pontas não reprova mais um e-mail válido
    // (o backend também normaliza: trim + minúsculas).
    email: z
      .string()
      .trim()
      .min(1, "Email é obrigatório")
      .email("Email inválido"),
    // Etapa (Repetir senha) — mínimo elevado de 6 para 8 caracteres, para
    // ficar igual ao backend (RegisterDto.senha, ver
    // backend-sensora/src/auth/dto/register.dto.ts — @MinLength(8)).
    telefone: z
      .string()
      .min(1, "Telefone é obrigatório")
      .refine((valor) => telefoneValido(valor), {
        message: "Telefone inválido",
      }),
    senha: z
      .string()
      .min(1, "Senha é obrigatória")
      .min(8, "A senha deve ter no mínimo 8 caracteres"),
    // `confirmarSenha` é validação só do frontend (nunca enviada ao
    // backend) — mesmo padrão já usado em app/reset-password/page.tsx e
    // app/(site)/conta/seguranca/page.tsx.
    confirmarSenha: z.string().min(1, "Confirme a senha"),
    aceiteTermos: z.boolean().refine((valor) => valor, {
      message: "Aceite os termos para criar a conta",
    }),
  })
  .refine((data) => data.senha === data.confirmarSenha, {
    message: "As senhas não coincidem",
    path: ["confirmarSenha"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

function SignUpForm({
  active,
  onSuccess,
  onSwitchToLogin,
}: {
  active: boolean;
  onSuccess: () => void;
  onSwitchToLogin: () => void;
}) {
  const [serverError, setServerError] = useState("");
  // `success` só trava o botão de submit depois do cadastro (disabled=
  // {isSubmitting || success} abaixo), para não criar a conta duas vezes.
  const [success, setSuccess] = useState(false);
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  // E-mail para o qual a confirmação foi enviada — abre o aviso grande.
  const [emailEnviado, setEmailEnviado] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      aceiteTermos: false,
      telefone: "",
      senha: "",
      confirmarSenha: "",
    },
  });

  const senhaValor = watch("senha");
  const confirmarValor = watch("confirmarSenha");
  const sugestaoEmail = sugerirEmail(watch("email") ?? "");
  const telefoneValor = watch("telefone");
  const telefoneInvalidoAoVivo =
    normalizarTelefone(telefoneValor).length >= 10 &&
    !telefoneValido(telefoneValor);
  const mostrarComparacao = confirmarValor.length > 0;
  const senhasIguais = senhaValor === confirmarValor;

  async function onSubmit(data: RegisterFormValues) {
    setServerError("");

    try {
      // `confirmarSenha` nunca é enviada ao backend — é validação só do
      // frontend (ver refine() do registerSchema acima e o mesmo padrão em
      // app/reset-password/page.tsx). RegisterPayload só aceita
      // nome/email/senha (backend-sensora/src/auth/dto/register.dto.ts).
      await registerUser({
        nome: data.nome,
        email: data.email,
        senha: data.senha,
        telefone: data.telefone,
      });
      setSuccess(true);
      // Aviso grande no centro da tela (não um Toast): a conta só entra
      // depois de confirmar o e-mail (AuthService.login), então o usuário
      // precisa ver isso. Só ao fechar no X volta ao modo Entrar (onSuccess).
      setEmailEnviado(data.email.trim());
    } catch (err) {
      setServerError(getErrorMessage(err, "Não foi possível criar a conta."));
    }
  }

  return (
    <form
      className="authswitch-form authswitch-sign-up-form"
      onSubmit={handleSubmit(onSubmit, () => {
        // No celular os campos rolam e o botão fica fixo. Sem isso, o
        // erro de um campo que ficou para cima (senha, telefone) aparece
        // fora da área visível e a pessoa acha que o botão não fez nada.
        requestAnimationFrame(() => {
          const erro = document.querySelector(
            ".authswitch-sign-up-form .authswitch-field-error, .authswitch-sign-up-form .has-error",
          );
          erro?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        });
      })}
      inert={!active}
      aria-hidden={!active}
    >
      <div className="authswitch-form-body">
      <h2 className="authswitch-title">Criar conta</h2>
      <p className="authswitch-subtitle">
        Leva menos de um minuto para começar.
      </p>

      <div className="authswitch-field">
        <label htmlFor="register-nome" className="sr-only">
          Nome
        </label>
        <div
          className={cn("authswitch-input-field", errors.nome && "has-error")}
        >
          <span className="authswitch-input-icon">
            <User className="h-[18px] w-[18px]" />
          </span>
          <input
            id="register-nome"
            type="text"
            placeholder="Nome"
            autoComplete="name"
            tabIndex={active ? 0 : -1}
            aria-invalid={!!errors.nome}
            aria-describedby={errors.nome ? "register-nome-error" : undefined}
            {...register("nome")}
          />
        </div>
        {errors.nome && (
          <p id="register-nome-error" className="authswitch-field-error">
            {errors.nome.message}
          </p>
        )}
      </div>

      <div className="authswitch-field">
        <label htmlFor="register-email" className="sr-only">
          Email
        </label>
        <div
          className={cn("authswitch-input-field", errors.email && "has-error")}
        >
          <span className="authswitch-input-icon">
            <Mail className="h-[18px] w-[18px]" />
          </span>
          <input
            id="register-email"
            type="email"
            placeholder="Email"
            autoComplete="email"
            tabIndex={active ? 0 : -1}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "register-email-error" : undefined}
            {...register("email")}
          />
        </div>
        {errors.email && (
          <p id="register-email-error" className="authswitch-field-error">
            {errors.email.message}
          </p>
        )}
        {/* Aviso de possível erro de digitação no domínio — só sugere,
            nunca impede o envio. */}
        {!errors.email && sugestaoEmail && (
          <p className="authswitch-field-hint" role="status" aria-live="polite">
            Você quis dizer{" "}
            <button
              type="button"
              className="authswitch-email-sugestao"
              tabIndex={active ? 0 : -1}
              onClick={() =>
                setValue("email", sugestaoEmail, { shouldValidate: true })
              }
            >
              {sugestaoEmail}
            </button>
            ?
          </p>
        )}
      </div>

      <div className="authswitch-field">
        <label htmlFor="register-telefone" className="sr-only">
          Telefone
        </label>
        <div
          className={cn(
            "authswitch-input-field",
            (telefoneInvalidoAoVivo || errors.telefone) && "has-error",
          )}
        >
          <span className="authswitch-input-icon">
            <Phone className="h-[18px] w-[18px]" />
          </span>
          <input
            id="register-telefone"
            type="tel"
            inputMode="tel"
            placeholder="Telefone"
            autoComplete="tel"
            tabIndex={active ? 0 : -1}
            aria-invalid={!!errors.telefone || telefoneInvalidoAoVivo}
            aria-describedby={
              telefoneInvalidoAoVivo || errors.telefone
                ? "register-telefone-error"
                : undefined
            }
            {...register("telefone", {
              onChange: (event: React.ChangeEvent<HTMLInputElement>) => {
                event.target.value = formatarTelefone(event.target.value);
              },
            })}
          />
        </div>
        {(telefoneInvalidoAoVivo || errors.telefone) && (
          <p id="register-telefone-error" className="authswitch-field-error">
            {telefoneInvalidoAoVivo
              ? "Telefone inválido"
              : errors.telefone?.message}
          </p>
        )}
      </div>

      <div className="authswitch-field">
        <label htmlFor="register-senha" className="sr-only">
          Senha
        </label>
        <div
          className={cn(
            "authswitch-input-field authswitch-input-field--has-toggle",
            errors.senha && "has-error",
          )}
        >
          <span className="authswitch-input-icon">
            <Lock className="h-[18px] w-[18px]" />
          </span>
          <input
            id="register-senha"
            type={senhaVisivel ? "text" : "password"}
            placeholder="Senha"
            autoComplete="new-password"
            tabIndex={active ? 0 : -1}
            aria-invalid={!!errors.senha}
            aria-describedby={errors.senha ? "register-senha-error" : undefined}
            {...register("senha")}
          />
          <button
            type="button"
            className="authswitch-toggle-visibility"
            tabIndex={active ? 0 : -1}
            onClick={() => setSenhaVisivel((v) => !v)}
            aria-label={senhaVisivel ? "Ocultar senha" : "Mostrar senha"}
          >
            {senhaVisivel ? (
              <EyeOff className="h-[18px] w-[18px]" />
            ) : (
              <Eye className="h-[18px] w-[18px]" />
            )}
          </button>
        </div>
        {senhaValor.length > 0 && senhaValor.length < 8 ? (
          <p id="register-senha-error" className="authswitch-field-error">
            A senha deve ter no mínimo 8 caracteres
          </p>
        ) : errors.senha ? (
          <p id="register-senha-error" className="authswitch-field-error">
            {errors.senha.message}
          </p>
        ) : (
          <p className="authswitch-field-hint">Mínimo de 8 caracteres.</p>
        )}
      </div>

      <div className="authswitch-field">
        <label htmlFor="register-confirmar-senha" className="sr-only">
          Repetir senha
        </label>
        <div
          className={cn(
            "authswitch-input-field authswitch-input-field--has-toggle",
            errors.confirmarSenha && "has-error",
          )}
        >
          <span className="authswitch-input-icon">
            <Lock className="h-[18px] w-[18px]" />
          </span>
          <input
            id="register-confirmar-senha"
            type={senhaVisivel ? "text" : "password"}
            placeholder="Repetir senha"
            autoComplete="new-password"
            tabIndex={active ? 0 : -1}
            aria-invalid={!!errors.confirmarSenha}
            aria-describedby={
              errors.confirmarSenha
                ? "register-confirmar-senha-error"
                : undefined
            }
            {...register("confirmarSenha")}
          />
          <button
            type="button"
            className="authswitch-toggle-visibility"
            tabIndex={active ? 0 : -1}
            onClick={() => setSenhaVisivel((v) => !v)}
            aria-label={senhaVisivel ? "Ocultar senha" : "Mostrar senha"}
          >
            {senhaVisivel ? (
              <EyeOff className="h-[18px] w-[18px]" />
            ) : (
              <Eye className="h-[18px] w-[18px]" />
            )}
          </button>
        </div>
        {mostrarComparacao ? (
          <p
            id="register-senhas-status"
            className={
              senhasIguais ? "authswitch-field-ok" : "authswitch-field-error"
            }
          >
            {senhasIguais ? "As senhas coincidem" : "As senhas não coincidem"}
          </p>
        ) : (
          errors.confirmarSenha && (
            <p
              id="register-confirmar-senha-error"
              className="authswitch-field-error"
            >
              {errors.confirmarSenha.message}
            </p>
          )
        )}
      </div>

      </div>

      <div className="authswitch-form-actions">
      {serverError && (
        <p role="alert" className="authswitch-alert">
          {serverError}
        </p>
      )}

      <label className="authswitch-legal">
        <input
          id="register-aceite"
          type="checkbox"
          tabIndex={active ? 0 : -1}
          aria-invalid={!!errors.aceiteTermos}
          {...register("aceiteTermos")}
        />{" "}
        <span>
          Li e aceito os{" "}
          <Link href="/termos-de-uso" target="_blank" rel="noopener noreferrer">
            Termos de Uso
          </Link>{" "}
          e a{" "}
          <Link
            href="/politica-de-privacidade"
            target="_blank"
            rel="noopener noreferrer"
          >
            Política de Privacidade
          </Link>
          .
        </span>
      </label>
      {errors.aceiteTermos && (
        <p className="authswitch-field-error">{errors.aceiteTermos.message}</p>
      )}

      <button
        type="submit"
        className="authswitch-btn"
        disabled={isSubmitting || success}
        tabIndex={active ? 0 : -1}
      >
        {isSubmitting ? (
          <>
            <span aria-hidden className="authswitch-spinner" />
            Criando conta...
          </>
        ) : (
          "Criar conta"
        )}
      </button>

      <p className="authswitch-alt">
        Já tem uma conta?{" "}
        <button
          type="button"
          tabIndex={active ? 0 : -1}
          onClick={onSwitchToLogin}
        >
          Entrar
        </button>
      </p>
      </div>

      {emailEnviado && (
        <AvisoEmailEnviado
          email={emailEnviado}
          onClose={() => {
            setEmailEnviado(null);
            onSuccess();
          }}
        />
      )}
    </form>
  );
}

// Aviso de "confirme seu e-mail" depois do cadastro: grande, no centro da
// tela, só fecha no X. Vai direto para o <body> (portal) para cobrir a tela
// inteira mesmo dentro dos painéis animados do Auth Switch.
function AvisoEmailEnviado({
  email,
  onClose,
}: {
  email: string;
  onClose: () => void;
}) {
  return createPortal(
    <div className="fixed inset-0 z-100 flex items-center justify-center bg-brand-navy/60 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="aviso-email-titulo"
        className="relative w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-2xl"
      >
        <button
          type="button"
          onClick={onClose}
          autoFocus
          aria-label="Fechar"
          className="absolute right-4 top-4 rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-brand-navy"
        >
          <X className="h-5 w-5" />
        </button>
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-brand-orange/10 text-brand-orange">
          <Mail className="h-8 w-8" />
        </span>
        <h2
          id="aviso-email-titulo"
          className="mt-5 text-2xl font-semibold text-brand-navy"
        >
          Conta criada!
        </h2>
        <p className="mt-3 text-slate-600">
          Enviamos um e-mail de confirmação para
          <strong className="mt-1 block break-all text-brand-navy">
            {email}
          </strong>
        </p>
        <p className="mt-3 text-sm text-slate-500">
          Abra o e-mail e clique no link para ativar sua conta. Só depois disso
          você consegue entrar. Não chegou? Confira a caixa de spam.
        </p>
      </div>
    </div>,
    document.body,
  );
}

// ---------------------------------------------------------------------------
// CSS — porte do original (21st.dev), classes prefixadas com "authswitch-"
// para não vazar para o resto do site (o demo original usa nomes genéricos
// como ".container"/".btn", que colidiriam com o utilitário `.container` do
// próprio Tailwind). Seletores, transforms, delays e breakpoints (870px/
// 570px) mantidos como no original — só cores, textos e o que está listado
// no comentário do topo do arquivo foram adaptados.
// ---------------------------------------------------------------------------

function texturaSvg(conteudo: string, largura: number, altura: number) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${largura}" height="${altura}">${conteudo}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const AUTH_GRAIN = texturaSvg(
  `<filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="4" stitchTiles="stitch"/></filter><rect width="100%" height="100%" filter="url(#n)" opacity="0.5"/>`,
  240,
  240,
);

const AUTH_SWITCH_CSS = `
.authswitch-page {
  position: relative;
  /* Correção (achado IMPORTANTE da auditoria mobile) — 100vh em navegadores
     mobile reais é calculado com a barra de endereço RECOLHIDA, maior que a
     área realmente visível quando ela está à mostra (típico no primeiro
     load). 100dvh acompanha a altura visível de verdade; \`height: 100vh\`
     continua declarado antes como fallback para navegadores sem suporte a
     dvh (cascata simplesmente ignora a segunda declaração nesse caso). */
  height: 100vh;
  height: 100dvh;
  width: 100%;
  background: var(--background);
}

.authswitch-back-link {
  position: absolute;
  top: 1.25rem;
  left: 1.25rem;
  z-index: 20;
}

.authswitch-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  background-color: #f6f3ec;
  background-image:
    radial-gradient(ellipse 90% 28% at 15% 35%, rgba(196, 90, 49, 0.22), transparent 55%),
    radial-gradient(ellipse 28% 80% at 72% 18%, rgba(2, 24, 61, 0.1), transparent 52%),
    radial-gradient(ellipse 70% 22% at 48% 78%, rgba(196, 90, 49, 0.14), transparent 50%),
    radial-gradient(ellipse 40% 55% at 88% 62%, rgba(255, 255, 255, 0.9), transparent 46%),
    url("${AUTH_GRAIN}");
  background-size: auto, auto, auto, auto, 320px 320px;
}

.authswitch-forms-container {
  position: absolute;
  width: 100%;
  height: 100%;
  top: 0;
  left: 0;
}

.authswitch-signin-signup {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  left: 75%;
  width: 50%;
  transition: 1s 0.7s ease-in-out;
  display: grid;
  grid-template-columns: 1fr;
  z-index: 5;
}

.authswitch-form {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  flex-direction: column;
  padding: 0 5rem;
  transition: all 0.2s 0.7s;
  overflow: hidden;
  grid-column: 1 / 2;
  grid-row: 1 / 2;
  width: 100%;
}

.authswitch-sign-up-form {
  opacity: 0;
  z-index: 1;
  pointer-events: none;
  /* O wrapper .signin-signup inteiro se desloca (left:75%↔25%) — quando
     este formulário fica visível, o wrapper está do lado esquerdo, então a
     borda perto do divisor/painel azul é a direita. Espelha o alinhamento
     do formulário de login (que por padrão já fica perto do azul do lado
     dele) para "Criar conta" ficar igual, perto do azul, no lado dele. */
  align-items: flex-end;
  /* Os campos rolam; termos + "Criar conta" ficam fora desse scroll
     (flex-shrink: 0), então o botão não some quando a tela é baixa.
     max-height limita; quando o conteúdo passa disso o body encolhe. */
  max-height: 100vh;
  max-height: 100dvh;
  overflow: hidden;
  justify-content: safe center;
  padding-top: 1.5rem;
  padding-bottom: 1.5rem;
}

.authswitch-form-body,
.authswitch-form-actions {
  width: 100%;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.authswitch-form-body {
  /* 0 de grow: em tela alta o botão fica logo abaixo dos campos, sem um
     vão no meio. 1 de shrink + min-height 0: em tela baixa os campos
     rolam e termos/"Criar conta" continuam na área visível. */
  flex: 0 1 auto;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.authswitch-form-actions {
  flex: 0 0 auto;
}

.authswitch-sign-in-form {
  z-index: 2;
}

.authswitch-title {
  font-size: 2.25rem;
  color: var(--brand-navy);
  margin-bottom: 0.4rem;
  font-weight: 700;
  width: 100%;
  max-width: 420px;
}

.authswitch-subtitle {
  font-size: 1rem;
  color: #6b7280;
  margin-bottom: 1.75rem;
  width: 100%;
  max-width: 420px;
}

.authswitch-field {
  width: 100%;
  max-width: 420px;
  margin: 0.6rem 0;
}

.authswitch-input-field {
  width: 100%;
  background-color: #f4f2ec;
  height: 58px;
  border-radius: 58px;
  display: grid;
  grid-template-columns: 15% 85%;
  padding: 0 0.35rem;
  position: relative;
  transition: 0.3s;
}

.authswitch-input-field:focus-within {
  background-color: #ece9e0;
  box-shadow: 0 0 0 2px var(--brand-navy);
}

.authswitch-input-field.has-error {
  box-shadow: 0 0 0 2px #f87171;
}

.authswitch-input-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #8a8a8a;
}

.authswitch-input-field input {
  background: none;
  outline: none;
  border: none;
  font-weight: 500;
  font-size: 1rem;
  color: var(--brand-navy);
  width: 100%;
  padding-right: 0.75rem;
  /* Sem isso, um valor mais longo que o pill (ex.: e-mail comprido no
     mobile) era cortado bruscamente na borda arredondada do input. */
  overflow: hidden;
  text-overflow: ellipsis;
}

/* Reserva espaço à direita só nos campos que de fato têm o botão de
   mostrar/ocultar senha sobreposto (senha/repetir senha) — nos demais
   (email/nome) o padding-right de 2rem era desperdiçado, empurrando o
   texto visível para fora do pill sem necessidade. */
.authswitch-input-field--has-toggle input {
  padding-right: 2rem;
}

.authswitch-input-field input::placeholder {
  color: #a3a3a3;
  font-weight: 400;
}

/* Achado do bug do quadrado azul: o autofill nativo do Chrome pinta o
   <input> com um "-webkit-box-shadow: 0 0 0 1000px <azul claro> inset"
   próprio do navegador, que nenhuma propriedade de background/CSS normal
   consegue sobrescrever — só um box-shadow inset mais específico. Como
   ".authswitch-input-field" é um grid de duas colunas (15% ícone / 85%
   input) com fundo #f4f2ec, o autofill acaba pintando só a coluna do
   input, criando o retângulo azul de duas cores visto no bug. Força o
   inset a usar a MESMA cor de fundo do pill (dois valores, um por estado,
   já que o wrapper muda de cor em :focus-within) — a transição gigante em
   background-color é o truque padrão para o Chrome não "piscar" o azul
   nativo antes de aplicar o override. */
.authswitch-input-field input:-webkit-autofill,
.authswitch-input-field input:-webkit-autofill:hover,
.authswitch-input-field input:-webkit-autofill:active {
  -webkit-text-fill-color: var(--brand-navy);
  -webkit-box-shadow: 0 0 0px 1000px #f4f2ec inset;
  box-shadow: 0 0 0px 1000px #f4f2ec inset;
  transition: background-color 5000s ease-in-out 0s;
}
.authswitch-input-field input:-webkit-autofill:focus {
  -webkit-text-fill-color: var(--brand-navy);
  -webkit-box-shadow: 0 0 0px 1000px #ece9e0 inset;
  box-shadow: 0 0 0px 1000px #ece9e0 inset;
  transition: background-color 5000s ease-in-out 0s;
}

.authswitch-toggle-visibility {
  position: absolute;
  right: 0.6rem;
  top: 50%;
  transform: translateY(-50%);
  color: #9ca3af;
  display: flex;
  align-items: center;
  justify-content: center;
  background: none;
  border: none;
  padding: 0.25rem;
  cursor: pointer;
}
.authswitch-toggle-visibility:hover {
  color: var(--brand-navy);
}

.authswitch-field-error {
  font-size: 0.75rem;
  color: #dc2626;
  margin-top: 0.3rem;
  margin-left: 0.85rem;
}
.authswitch-field-ok {
  font-size: 0.75rem;
  color: #15803d;
  margin-top: 0.3rem;
  margin-left: 0.85rem;
}
.authswitch-field-hint {
  font-size: 0.75rem;
  color: #6b7280;
  margin-top: 0.3rem;
  margin-left: 0.85rem;
}
.authswitch-email-sugestao {
  font-weight: 600;
  color: #1e293b;
  text-decoration: underline;
  text-underline-offset: 2px;
}
.authswitch-email-sugestao:hover {
  color: #c2410c;
}

.authswitch-remember {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  max-width: 420px;
  margin: 0.2rem 0 0.1rem 0.85rem;
  font-size: 0.8rem;
  color: var(--brand-navy);
  cursor: pointer;
}
/* Interruptor: cinza desligado, azul-marinho ligado. */
.authswitch-remember input {
  appearance: none;
  flex-shrink: 0;
  position: relative;
  cursor: pointer;
  width: 2.3rem;
  height: 1.3rem;
  border-radius: 999px;
  background: #cbd5e1;
  transition: background-color 0.2s;
}
.authswitch-remember input::after {
  content: "";
  position: absolute;
  top: 0.15rem;
  left: 0.15rem;
  width: 1rem;
  height: 1rem;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 3px rgb(0 0 0 / 0.25);
  transition: transform 0.2s;
}
.authswitch-remember input:checked {
  background: var(--brand-navy);
}
.authswitch-remember input:checked::after {
  transform: translateX(1rem);
}

.authswitch-forgot {
  width: 100%;
  max-width: 420px;
  text-align: right;
  margin: -0.15rem 0 0.4rem;
}
.authswitch-forgot a {
  font-size: 0.8rem;
  font-weight: 500;
  color: var(--brand-navy);
}
.authswitch-forgot a:hover {
  color: var(--brand-orange);
  text-decoration: underline;
}

.authswitch-legal {
  width: 100%;
  max-width: 420px;
  margin-top: 0.35rem;
  font-size: 0.8125rem;
  line-height: 1.45;
  color: #6b7280;
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  cursor: pointer;
}
.authswitch-legal input {
  width: 1.15rem;
  height: 1.15rem;
  margin-top: 0.12rem;
  flex-shrink: 0;
  accent-color: var(--brand-navy);
}
.authswitch-legal a {
  color: var(--brand-navy);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.authswitch-btn {
  width: 100%;
  max-width: 420px;
  background-color: var(--brand-navy);
  border: none;
  outline: none;
  height: 54px;
  border-radius: 54px;
  color: #fff;
  font-weight: 600;
  margin: 0.75rem 0 0.4rem;
  cursor: pointer;
  transition: 0.3s;
  font-size: 1rem;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
}
.authswitch-btn:hover:not(:disabled) {
  background-color: var(--brand-navy-light);
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(2, 24, 61, 0.25);
}
.authswitch-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.authswitch-spinner {
  height: 0.9rem;
  width: 0.9rem;
  border-radius: 9999px;
  border: 2px solid rgba(255, 255, 255, 0.4);
  border-top-color: #fff;
  animation: authswitch-spin 0.6s linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  .authswitch-spinner {
    animation-duration: 1.4s;
  }
}
@keyframes authswitch-spin {
  to {
    transform: rotate(360deg);
  }
}

.authswitch-alert {
  width: 100%;
  max-width: 420px;
  border-radius: 10px;
  border: 1px solid #fecaca;
  background: #fef2f2;
  color: #b91c1c;
  padding: 0.6rem 0.9rem;
  font-size: 0.85rem;
  margin: 0.35rem 0;
}
.authswitch-alert.success {
  border-color: #bbf7d0;
  background: #f0fdf4;
  color: #15803d;
}

.authswitch-logo {
  margin-bottom: 0.5rem;
}

.authswitch-panels-container {
  position: absolute;
  height: 100%;
  width: 100%;
  top: 0;
  left: 0;
  display: grid;
  grid-template-columns: repeat(2, 1fr);
}

.authswitch-panel {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: space-around;
  text-align: center;
  z-index: 6;
}

.authswitch-left-panel {
  pointer-events: all;
  padding: 3rem 17% 2rem 12%;
}

.authswitch-right-panel {
  pointer-events: none;
  padding: 3rem 12% 2rem 17%;
  /* Espelha o painel esquerdo: sem isso, align-items:flex-end (herdado de
     .authswitch-panel) empurra o conteúdo para a borda externa em vez da
     borda interna (perto do divisor), ficando inconsistente com o painel
     esquerdo — que já hugueia o divisor por padrão. */
  align-items: flex-start;
}

.authswitch-content {
  color: #fff;
  transition: transform 0.9s ease-in-out;
  transition-delay: 0.6s;
}

.authswitch-content h3 {
  font-weight: 600;
  line-height: 1.15;
  font-size: 1.4rem;
  margin-bottom: 0.6rem;
  margin-top: 0.5rem;
}

.authswitch-content p {
  font-size: 0.9rem;
  padding: 0.4rem 0 1rem;
  color: rgba(255, 255, 255, 0.85);
}

.authswitch-btn-transparent {
  margin: 0;
  background: none;
  border: 2px solid #fff;
  width: 150px;
  height: 42px;
  font-weight: 600;
  font-size: 0.8rem;
  color: #fff;
}
.authswitch-btn-transparent:hover {
  background: rgba(255, 255, 255, 0.12);
  border-color: var(--brand-orange);
  transform: translateY(-2px);
  box-shadow: none;
}

/* No celular o "Entrar" do painel azul some: o único botão de ação é
   "Criar conta". A troca de modo fica neste link, embaixo do botão. */
.authswitch-alt {
  display: none;
  width: 100%;
  max-width: 420px;
  margin: 0.15rem 0 0;
  text-align: center;
  font-size: 0.9rem;
  color: #4b5563;
}
.authswitch-alt button {
  background: none;
  border: none;
  padding: 0.15rem;
  font: inherit;
  font-weight: 700;
  color: var(--brand-navy);
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.authswitch-alt button:hover {
  color: var(--brand-orange);
}

.authswitch-right-panel .authswitch-content {
  transform: translateX(800px);
}

.authswitch-container.sign-up-mode::before {
  transform: translate(100%, -50%);
  right: 52%;
}

.authswitch-container.sign-up-mode .authswitch-left-panel .authswitch-content {
  transform: translateX(-800px);
}

.authswitch-container.sign-up-mode .authswitch-signin-signup {
  left: 25%;
}

.authswitch-container.sign-up-mode .authswitch-sign-up-form {
  opacity: 1;
  z-index: 2;
  pointer-events: auto;
}

.authswitch-container.sign-up-mode .authswitch-sign-in-form {
  opacity: 0;
  z-index: 1;
  pointer-events: none;
}

.authswitch-container.sign-up-mode .authswitch-right-panel .authswitch-content {
  transform: translateX(0%);
}

.authswitch-container.sign-up-mode .authswitch-left-panel {
  pointer-events: none;
}

.authswitch-container.sign-up-mode .authswitch-right-panel {
  pointer-events: all;
}

.authswitch-container::before {
  content: "";
  position: absolute;
  height: 220vmax;
  width: 220vmax;
  top: -10%;
  right: 48%;
  transform: translateY(-50%);
  background-color: var(--brand-navy);
  background-image:
    radial-gradient(ellipse 80% 24% at 22% 38%, rgba(255, 255, 255, 0.28), transparent 52%),
    radial-gradient(ellipse 26% 78% at 68% 24%, rgba(196, 90, 49, 0.42), transparent 50%),
    radial-gradient(ellipse 64% 20% at 46% 74%, rgba(255, 255, 255, 0.16), transparent 48%),
    linear-gradient(155deg, #02183d 0%, #1c4a7a 48%, #02183d 100%);
  background-blend-mode: screen, soft-light, screen, normal;
  transition: 1.8s ease-in-out;
  border-radius: 50%;
  z-index: 6;
}

@media (prefers-reduced-motion: reduce) {
  .authswitch-signin-signup,
  .authswitch-content,
  .authswitch-container::before {
    transition-duration: 0.01ms !important;
    transition-delay: 0s !important;
  }
}

@media (max-width: 870px) {
  /* No celular, "Voltar ao início" fica na linha do "Esqueci minha senha":
     solto no topo, ele caía por cima do título "Entrar" em telas baixas. */
  .authswitch-container .authswitch-forgot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    margin-top: 0.75rem;
  }
  .authswitch-forgot .authswitch-back-link {
    position: static;
  }
  .authswitch-signin-signup {
    width: 100%;
    top: 95%;
    transform: translate(-50%, -100%);
    transition: 1s 0.8s ease-in-out;
  }
  /* No mobile o formulário ocupa a largura toda e não há mais painel azul
     do lado — os dois formulários voltam a alinhar à esquerda, como o
     resto dos formulários do Sensora.
     60dvh vale só fora do modo cadastro: os dois forms dividem a mesma
     célula do grid, então a altura do form oculto empurra o de entrar.
     No modo cadastro o bloco mais abaixo solta esse teto. */
  .authswitch-sign-up-form {
    align-items: flex-start;
    /* Altura fixa (não só max-height): o form de cadastro, mesmo invisível,
       define a célula compartilhada com o de entrar. Sem isso o bloco de
       entrar sobe e abre um vão entre o painel azul e os campos. */
    height: 60vh;
    height: 60dvh;
    max-height: 60vh;
    max-height: 60dvh;
  }
  .authswitch-form-body,
  .authswitch-form-actions {
    align-items: flex-start;
  }
  .authswitch-signin-signup,
  .authswitch-container.sign-up-mode .authswitch-signin-signup {
    left: 50%;
  }
  .authswitch-panels-container {
    grid-template-columns: 1fr;
    grid-template-rows: 1fr 2fr 1fr;
  }
  .authswitch-panel {
    flex-direction: row;
    justify-content: space-around;
    align-items: center;
    padding: 2rem 8%;
    grid-column: 1 / 2;
  }
  .authswitch-right-panel {
    grid-row: 3 / 4;
  }
  .authswitch-left-panel {
    grid-row: 1 / 2;
  }
  .authswitch-content {
    padding-right: 0;
    transition: transform 0.9s ease-in-out;
    transition-delay: 0.8s;
  }
  .authswitch-logo {
    display: none;
  }
  .authswitch-content h3 {
    font-size: 1.05rem;
  }
  .authswitch-content p {
    font-size: 0.72rem;
    padding: 0.35rem 0;
  }
  .authswitch-btn-transparent {
    width: 120px;
    height: 36px;
    font-size: 0.7rem;
  }

  .authswitch-container::before {
    width: 180vmax;
    height: 180vmax;
    transform: translateX(-50%);
    left: 30%;
    bottom: 68%;
    right: initial;
    top: initial;
    transition: 2s ease-in-out;
  }
  .authswitch-container.sign-up-mode::before {
    transform: translate(-50%, 100%);
    bottom: 32%;
    right: initial;
  }
  .authswitch-container.sign-up-mode .authswitch-left-panel .authswitch-content {
    transform: translateY(-300px);
  }
  .authswitch-container.sign-up-mode .authswitch-right-panel .authswitch-content {
    transform: translateY(0px);
  }
  .authswitch-right-panel .authswitch-content {
    transform: translateY(300px);
  }
  .authswitch-container.sign-up-mode .authswitch-signin-signup {
    top: 5%;
    transform: translate(-50%, 0);
  }

  /* Correção (achado IMPORTANTE da auditoria mobile) — defensiva, junto do
     max-height acima: .authswitch-right-panel tem pointer-events:all neste
     estado (regra base, linha ~1177) para o botão "Entrar" funcionar, e
     fica acima do formulário em z-index. Restringe a área que realmente
     captura clique só ao próprio botão — o resto do painel (fundo/texto,
     invisível atrás do formulário neste estado) deixa de engolir toques
     destinados ao formulário, mesmo que a caixa role até bem perto da
     borda entre os dois. Não muda nada visualmente (pointer-events não
     afeta renderização) nem o modo login (só dentro de .sign-up-mode). */
  .authswitch-container.sign-up-mode .authswitch-right-panel {
    pointer-events: none;
  }
  .authswitch-container.sign-up-mode .authswitch-right-panel .authswitch-btn-transparent {
    pointer-events: auto;
  }

  /* Cadastro no celular: a pessoa via "Entrar" no painel azul e não achava
     "Criar conta", que ficava no scroll. O form passa a ocupar a tela, os
     campos rolam, e termos + botão + "Já tem uma conta?" ficam fixos
     embaixo. O painel azul (e o círculo) saem — o link .authswitch-alt
     faz a troca para entrar. */
  .authswitch-container.sign-up-mode {
    --auth-mobile-footer: env(safe-area-inset-bottom, 0px);
  }
  .authswitch-container.sign-up-mode .authswitch-signin-signup {
    top: 0;
    height: calc(100% - var(--auth-mobile-footer));
    transform: translate(-50%, 0);
    overflow: hidden;
    grid-template-rows: minmax(0, 1fr);
  }
  .authswitch-container.sign-up-mode .authswitch-sign-up-form {
    height: 100%;
    max-height: 100%;
    min-height: 0;
    overflow: hidden;
    justify-content: safe center;
    padding: 1.15rem 1.25rem calc(0.85rem + env(safe-area-inset-bottom, 0px));
  }
  .authswitch-container.sign-up-mode .authswitch-title {
    font-size: 1.85rem;
    margin-bottom: 0.15rem;
  }
  .authswitch-container.sign-up-mode .authswitch-subtitle {
    margin-bottom: 0.65rem;
    font-size: 0.92rem;
  }
  .authswitch-container.sign-up-mode .authswitch-field {
    margin: 0.38rem 0;
  }
  .authswitch-container.sign-up-mode .authswitch-input-field {
    height: 50px;
  }
  .authswitch-container.sign-up-mode .authswitch-btn {
    margin-top: 0.55rem;
  }
  .authswitch-container.sign-up-mode .authswitch-alt {
    display: block;
  }
  .authswitch-container.sign-up-mode .authswitch-right-panel {
    visibility: hidden;
  }
  .authswitch-container.sign-up-mode::before {
    transform: translate(-50%, 100%);
    bottom: 0;
  }
}

@media (max-width: 570px) {
  .authswitch-form {
    padding: 0 1.25rem;
  }
  .authswitch-content {
    padding: 0.5rem 1rem;
  }
}
`;
