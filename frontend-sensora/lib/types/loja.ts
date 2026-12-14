// Tipos da camada lógica da Loja, portados de frontend/services e frontend/lib
// (projeto JS original) e conferidos contra os DTOs/entities reais do
// backend (src/*/dto, src/usuarios/entities/usuario.entity.ts,
// prisma/schema.prisma) para bater exatamente com o que a API espera e
// devolve — nada aqui foi inventado.
//
// Nota sobre preço/total: os services do backend (produtos.service.ts,
// pedidos.service.ts, itens-pedido.service.ts) normalizam explicitamente
// todo campo Decimal do Prisma com Number(...) antes de devolver a
// resposta (ver paraPedido/paraProduto/paraItemPedido) — os campos
// monetários de entidade são `number` tanto nas rotas internas quanto na
// pública, batendo com as classes Produto/Pedido/ItemPedido em
// backend/src/*/entities/*.entity.ts.

export enum PerfilUsuario {
  ADMIN = "ADMIN",
  VENDEDOR = "VENDEDOR",
  CLIENTE = "CLIENTE",
}

// Espelha backend/src/common/constants/roles.constants.ts (STAFF_ROLES) —
// quem pode entrar no shell do Admin (/workspace-x/*, Etapa 8.12 — antes
// /admin/*) no frontend. É só defesa em
// profundidade: quem decide de verdade continua sendo o RolesGuard do
// backend, esta lista nunca deve ser tratada como fonte de autorização real.
export const STAFF_ROLES: PerfilUsuario[] = [PerfilUsuario.ADMIN, PerfilUsuario.VENDEDOR];

export enum StatusPedido {
  PENDENTE = "PENDENTE",
  PAGO = "PAGO",
  CANCELADO = "CANCELADO",
  // Etapa 5B.7 (fluxo de reembolso) — espelha o enum StatusPedido do backend
  // (backend-sensora/prisma/schema.prisma), que já tem esses dois valores
  // desde a Etapa 5B.2. PAGO -> REEMBOLSO_SOLICITADO (POST
  // /pedidos/meus/:id/cancelar-pago, Etapa 5B.4) -> REEMBOLSADO (confirmado
  // só pelo webhook PAYMENT_REFUNDED, Etapa 5B.5/5B.6 — nunca pelo frontend).
  REEMBOLSO_SOLICITADO = "REEMBOLSO_SOLICITADO",
  REEMBOLSADO = "REEMBOLSADO",
}

// Etapa 6.6 (Status de Envio) — eixo logístico, deliberadamente separado de
// StatusPedido (financeiro). Espelha backend/src/pedidos/enums/
// status-envio.enum.ts. MVP cobre só NAO_ENVIADO -> ENVIADO; ver auditoria
// da Etapa 6.6 para por que ENTREGUE/rastreamento real ficam fora deste
// enum por enquanto.
export enum StatusEnvio {
  NAO_ENVIADO = "NAO_ENVIADO",
  ENVIADO = "ENVIADO",
}

// Infraestrutura Fiscal (preparação arquitetural, backend-sensora/src/fiscal/) —
// espelha backend/src/fiscal/enums/status-fiscal.enum.ts só para alinhar o
// tipo `Pedido` abaixo com o que GET /pedidos/:id já devolve
// (PedidosService.findOne inclui `notaFiscal`). Nenhuma tela usa este tipo
// ainda — nenhuma UI fiscal foi criada nesta etapa.
export enum StatusFiscal {
  NAO_EMITIDA = "NAO_EMITIDA",
  PROCESSANDO = "PROCESSANDO",
  EMITIDA = "EMITIDA",
  REJEITADA = "REJEITADA",
  ERRO = "ERRO",
  CANCELADA = "CANCELADA",
}

// Espelha backend/src/fiscal/entities/nota-fiscal.entity.ts#NotaFiscalResumo
// — subconjunto mínimo que acompanha o Pedido no detalhe.
export type NotaFiscalResumo = {
  id: number;
  status: StatusFiscal;
  numero?: string | null;
  serie?: string | null;
  chaveAcesso?: string | null;
  emitidoEm?: string | null;
};

// Resposta de GET /imagekit/auth (backend, Etapa 2) — token/expire/signature
// gerados sob demanda a cada chamada; nunca inclui a privateKey.
export type ImagekitAuthParams = {
  token: string;
  expire: number;
  signature: string;
  publicKey: string;
  urlEndpoint: string;
};

export type JwtPayload = {
  sub: number;
  email: string;
  perfil: PerfilUsuario;
  iat?: number;
  exp?: number;
};

export type AuthResponse = {
  access_token: string;
  refresh_token: string;
};

export type LoginPayload = {
  email: string;
  senha: string;
  dispositivoToken?: string;
};

// Em aparelho novo, a equipe recebe um desafio no lugar dos tokens.
export type LoginResponse = AuthResponse | { desafioId: string };

export type VerificarCodigoPayload = {
  desafioId: string;
  codigo: string;
};

export type RegisterPayload = {
  nome: string;
  email: string;
  senha: string;
  telefone: string;
};

export type CategoriaResumo = {
  id: number;
  nome: string;
  slug: string;
};

export type Categoria = {
  id: number;
  nome: string;
  slug: string;
  descricao?: string | null;
};

// Coleção de data festiva (Natal, Páscoa...) — só aparece na loja quando ativa.
export type Colecao = {
  id: number;
  nome: string;
  slug: string;
  titulo?: string;
  descricao?: string;
  imagemUrl?: string;
  ativo: boolean;
  produtoIds: number[];
};

export type ColecaoPayload = {
  nome: string;
  titulo?: string;
  descricao?: string;
  imagemUrl?: string;
  ativo?: boolean;
  produtoIds?: number[];
};

export type CreateCategoriaPayload = {
  nome: string;
  descricao?: string;
};

export type UpdateCategoriaPayload = Partial<CreateCategoriaPayload>;

export type Produto = {
  id: number;
  nome: string;
  slug: string;
  descricao?: string | null;
  preco: number;
  quantidade: number;
  imagemUrl?: string | null;
  /** Galeria na ordem da loja; a 1ª é a capa (= imagemUrl). */
  imagens?: string[];
  aroma?: string | null;
  ativo: boolean;
  destaque: boolean;
  categoriaId?: number | null;
  categoria?: CategoriaResumo | null;
};

export type CreateProdutoPayload = {
  nome: string;
  descricao?: string;
  aroma?: string;
  imagemUrl?: string;
  /** Quando enviada, define a capa (imagemUrl = imagens[0]) no backend. */
  imagens?: string[];
  ativo?: boolean;
  destaque?: boolean;
  categoriaId?: number;
  preco: number;
  quantidade: number;
};

export type UpdateProdutoPayload = Partial<CreateProdutoPayload>;

// Uma mudança da edição em lote. Espelha AlteracaoProdutoDto do backend:
// só o id e os campos que mudam (preço, estoque ou status).
export type AlteracaoProduto = {
  id: number;
  preco?: number;
  quantidade?: number;
  somarEstoque?: number;
  ativo?: boolean;
};

export type Cliente = {
  id: number;
  nome: string;
  email: string;
  telefone: string;
  cpf: string;
  endereco: string;
};

export type CreateClientePayload = {
  nome: string;
  email: string;
  telefone: string;
  cpf: string;
  endereco: string;
};

export type UpdateClientePayload = Partial<CreateClientePayload>;

// Endereços de entrega do próprio usuário autenticado (Task 8 — Carrinho/
// Checkout). Espelha exatamente backend/src/enderecos/entities/
// endereco.entity.ts e create-endereco.dto.ts — usuarioId nunca é enviado
// pelo frontend, o backend sempre o extrai do token (ver services/enderecos.ts).
export type Endereco = {
  id: number;
  usuarioId: number;
  rua: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  estado: string;
  cep: string;
  padrao: boolean;
};

export type CreateEnderecoPayload = {
  rua: string;
  numero: string;
  complemento?: string;
  bairro: string;
  cidade: string;
  estado: string;
  cep: string;
  padrao?: boolean;
};

// Etapa 4 (Minha Conta / Endereços) — espelha UpdateEnderecoDto
// (PartialType(CreateEnderecoDto) no backend).
export type UpdateEnderecoPayload = Partial<CreateEnderecoPayload>;

export type Pedido = {
  id: number;
  numero: string;
  data: string;
  status: StatusPedido;
  total: number;
  // Legado (Stripe) — preservado só para pedidos antigos (Task 21).
  stripeSessionId?: string | null;
  // Id do Asaas Checkout — gateway ativo a partir da Task 21.
  asaasCheckoutId?: string | null;
  clienteEmail?: string | null;
  clienteNome?: string | null;
  usuarioId?: number | null;
  // Etapa 6.5 (Frete) — snapshot do endereço de entrega e do frete
  // validado nesta compra (ver backend/src/pedidos/entities/pedido.entity.ts).
  // Ausentes em pedidos criados antes desta etapa.
  enderecoCep?: string | null;
  enderecoRua?: string | null;
  enderecoNumero?: string | null;
  enderecoComplemento?: string | null;
  enderecoBairro?: string | null;
  enderecoCidade?: string | null;
  enderecoEstado?: string | null;
  freteValor?: number | null;
  freteTransportadora?: string | null;
  freteServico?: string | null;
  fretePrazoDias?: number | null;
  cupomCodigo?: string | null;
  desconto?: number | null;
  // Etapa 6.6 (Status de Envio) — `statusEnvio` sempre presente (default
  // NAO_ENVIADO no backend, ver schema.prisma); `enviadoEm` só é preenchido
  // depois de POST /pedidos/:id/marcar-enviado (services/pedidos.ts). Ao
  // exibir `enviadoEm`, usar o fuso America/Sao_Paulo (não UTC): diferente
  // de `data` acima (que representa um DIA de calendário, sempre meia-noite
  // UTC — por isso forçar UTC na exibição é o que corrige o bug de fuso),
  // `enviadoEm` é um instante real (`new Date()` no momento do clique) —
  // forçar UTC aqui reintroduziria o mesmo bug de fuso na direção oposta
  // para envios marcados à noite no horário de Brasília.
  statusEnvio: StatusEnvio;
  enviadoEm?: string | null;
  // Cliente confirmou o recebimento ("Recebi meu pedido") — mesmo fuso de
  // `enviadoEm` na exibição.
  recebidoEm?: string | null;
  codigoRastreio?: string | null;
  // Etiqueta do Melhor Envio já gerada (botão "Imprimir etiqueta").
  etiquetaGeradaEm?: string | null;

  // Infraestrutura Fiscal (preparação arquitetural) — só para alinhar com o
  // que GET /pedidos/:id já devolve (PedidosService.findOne); sempre `null`
  // hoje, já que nenhum código cria NotaFiscal automaticamente ainda.
  // Nenhuma tela lê este campo nesta etapa.
  notaFiscal?: NotaFiscalResumo | null;
};

// Payload de POST /checkout/session (Task 10) — espelha exatamente
// CreateCheckoutSessionDto (backend/src/checkout/dto/create-checkout-session.dto.ts).
// Só produtoId+quantidade por item: preço, estoque e total são recalculados
// no backend a partir do produto real (ProdutosService), nunca confiados no
// que o frontend envia — ver services/checkout.ts.
export type CheckoutItemPayload = {
  produtoId: number;
  quantidade: number;
};

// Espelha GET/PUT /carrinho (Carrinho / ItemCarrinho no backend). Preço,
// nome e estoque vêm do produto real no servidor, nunca do que o cliente
// tentou gravar — o PUT só aceita produtoId+quantidade.
export type ItemCarrinho = {
  produtoId: number;
  quantidade: number;
  nome: string;
  slug: string;
  preco: number;
  imagemUrl?: string;
  estoqueConhecido: number;
};

export type Carrinho = {
  itens: ItemCarrinho[];
};

// Etapa 6.5 (Frete) — só o id do serviço escolhido na cotação (ver
// services/frete.ts), nunca preço/prazo: o backend recotiza e valida esta
// opção antes de aceitar o pedido (mesmo raciocínio de nunca confiar em
// preço/estoque de produto vindo do frontend).
// Etapa "Dados do Cliente / Cadastro" (achado da auditoria) — `clienteNome`
// removido deste payload de propósito: o backend agora usa Usuario.nome
// (buscado no próprio CheckoutService.createSession), nunca mais um nome
// enviado pelo frontend — mesmo raciocínio de nunca confiar em preço/
// estoque/frete vindos do cliente, aplicado aqui pela primeira vez ao nome.
// `cpf` é obrigatório na compra: o backend grava em Usuario antes de
// criar a sessão (nota fiscal e etiqueta do Melhor Envio).
export type CriarSessaoCheckoutPayload = {
  itens: CheckoutItemPayload[];
  clienteEmail: string;
  cpf: string;
  enderecoId: number;
  freteServicoId: number;
  codigoCupom?: string;
};

// Etapa 6.5 (Frete) — payload de POST /checkout/frete/cotacao. Espelha
// CotarFreteDto (backend/src/checkout/dto/cotar-frete.dto.ts).
export type CotarFretePayload = {
  itens: CheckoutItemPayload[];
  enderecoId: number;
};

// Espelha OpcaoFreteResponse (backend/src/checkout/entities/opcao-frete.entity.ts).
export type OpcaoFrete = {
  id: number;
  transportadora: string;
  servico: string;
  preco: number;
  prazoDias: number;
};

// Vistoria das Integrações (Admin) — espelha GET /admin/melhor-envio/status
// (backend/src/melhor-envio/melhor-envio.controller.ts). `configured`
// (credenciais OAuth2 presentes) e `conectado` (token já salvo — fluxo OAuth
// já concluído alguma vez) são conceitos DIFERENTES, ver
// MelhorEnvioService.obterStatusConexao: configurado sem nunca ter
// conectado é um estado real. `ambiente`/`expiresAt` não são secretos
// (sandbox/produção e a validade do token, nunca o token em si).
export type MelhorEnvioStatusResponse = {
  configured: boolean;
  conectado: boolean;
  ambiente: "sandbox" | "production";
  expiresAt: string | null;
};

export type MelhorEnvioConectarResponse = {
  url: string;
};

// Vistoria das Integrações (Admin) — resultado de uma verificação real sob
// demanda ("Verificar agora"), sempre read-only e disparada só quando o
// ADMIN clica (nunca automática). `operational` reflete se a chamada de
// leitura contra o provedor teve sucesso agora — distinto de `configured`
// (só confirma que a credencial existe, nunca que ela funciona de verdade).
// `mensagem` é sempre texto seguro (nunca ecoa o corpo de erro do provedor
// nem qualquer secret) — ver AsaasService/ImagekitService/
// MelhorEnvioService.verificarOperacional (backend).
export type VerificacaoOperacionalResponse = {
  operational: boolean;
  mensagem?: string;
};

// Central de Integrações (Admin) — espelha GET /admin/asaas/status
// (backend). `configured` é só um booleano derivado (nunca a credencial em
// si); `baseUrl` não é secreto (é só o host da API); `gatewayAtivo` reflete
// CHECKOUT_GATEWAY (também não secreto) — nenhum campo carrega API key.
export type AsaasStatusResponse = {
  configured: boolean;
  baseUrl?: string;
  gatewayAtivo: "asaas" | "stripe";
};

// Espelha GET /admin/mail/status (backend). `from` é o EMAIL_FROM
// configurado — endereço que já aparece para qualquer destinatário de um
// e-mail da Sensora, nunca secreto (RESEND_API_KEY nunca é retornada).
export type ResendStatusResponse = {
  configured: boolean;
  from?: string;
};

// Espelha GET /imagekit/status (backend). `urlEndpoint` é a URL pública do
// CDN do ImageKit — já usada para montar URL de imagem de produto em
// qualquer página pública da loja, nunca secreta.
export type ImagekitStatusResponse = {
  configured: boolean;
  urlEndpoint?: string;
};

// Espelha CheckoutSessionResponse (backend/src/checkout/entities/checkout-session.entity.ts).
// `url` é a página hospedada de pagamento (Asaas Checkout a partir da Task
// 21) — a Task 11 é quem redireciona para ela; esta task só a obtém e guarda.
export type CheckoutSessionResponse = {
  sessionId: string;
  url: string;
};

// Espelha GET /checkout/pendente (CheckoutPendenteLookupResponse no backend).
// Pedido PENDENTE do usuário autenticado, para o banner "Você tem uma compra
// para pagar" — a URL de pagamento só sai em POST /checkout/pendente.
export type CheckoutPendente = {
  pedidoId: number;
  pedidoNumero: string;
  total: number;
};

export type CheckoutPendenteLookup = {
  pendente: CheckoutPendente | null;
};

// GET /admin/checkout/pendentes — sacola parada e Pedido PENDENTE ainda
// no prazo, para a equipe acompanhar quem não terminou a compra.
export type TipoAcompanhamentoAdmin = "CARRINHO" | "CHECKOUT";

export type ItemAcompanhamentoAdmin = {
  produtoId: number;
  nome: string;
  quantidade: number;
  preco: number;
};

export type CheckoutPendenteAdmin = {
  id: string;
  tipo: TipoAcompanhamentoAdmin;
  clienteNome: string | null;
  clienteEmail: string | null;
  clienteTelefone: string | null;
  usuarioId: number | null;
  itens: ItemAcompanhamentoAdmin[];
  total: number;
  paradoEm: string;
  minutosParado: number;
  lembreteEnviadoEm: string | null;
  pedidoId: number | null;
  numero: string | null;
  minutosRestantes: number | null;
};

// Espelha CheckoutSessionStatus (backend/src/checkout/entities/checkout-session.entity.ts).
// Etapa 2 (Minha Conta) — usado por /checkout/sucesso para confirmar o
// status real antes de esvaziar o carrinho (ver services/checkout.ts).
// `status` reflete Pedido.status (StatusPedido: PENDENTE/PAGO/CANCELADO)
// sempre que há um pedido vinculado ao sessionId — só cai para o valor cru
// do gateway (ex.: `payment_status` do Stripe legado) no caso raro de não
// haver nenhum pedido vinculado. Tipado como `string` de propósito (não o
// enum fechado) por causa desse fallback.
export type CheckoutSessionStatus = {
  sessionId: string;
  status: string;
  pedidoId?: number;
  pedidoNumero?: string;
};

// Etapa 8.1 (HIGH-01 — fechamento da venda manual) — `status` foi removido
// deste payload de propósito: não existe venda manual, o backend
// (CreatePedidoDto) não whitelist mais este campo, então enviá-lo faria a
// requisição ser rejeitada (ValidationPipe forbidNonWhitelisted). Todo
// pedido criado pelo Admin nasce PENDENTE; a única forma legítima de virar
// PAGO é o fluxo real de pagamento (Checkout/Asaas + webhook CHECKOUT_PAID).
export type CreatePedidoPayload = {
  numero: string;
  data: string;
  total: number;
};

export type UpdatePedidoPayload = Partial<CreatePedidoPayload>;

export type ItemPedido = {
  id: number;
  pedidoId: number;
  produtoId: number;
  quantidade: number;
  precoUnitario: number;
  subtotal: number;
};

// Formato real de GET /pedidos/:id/itens (ver backend/src/pedidos/entities/
// pedido-com-itens.entity.ts e pedidos.service.ts#buscarPedidoComItens) —
// objeto aninhado, não achatado: { pedido, itens, total }. `total` aqui é o
// total recalculado a partir dos itens (number), distinto de `pedido.total`
// (persistido no banco, string) — a página de detalhe usa a diferença entre
// os dois para saber se precisa sincronizar o total do pedido.
export type PedidoComItens = {
  pedido: Pedido;
  itens: ItemPedido[];
  total: number;
};

// Espelha ItemPedidoDetalhado/PedidoComItensDetalhado
// (backend/src/pedidos/entities/pedido-com-itens-detalhado.entity.ts) —
// resposta de GET /pedidos/meus/:id (Etapa 2, Minha Conta). Distinto de
// ItemPedido/PedidoComItens (usados pelo Admin): aqui o item já vem com
// nome/imagem do produto, porque a tela do cliente não deve fazer um
// segundo fetch de todo o catálogo só para rotular os itens do pedido.
export type ItemPedidoDetalhado = {
  id: number;
  pedidoId: number;
  produtoId: number;
  produtoNome: string;
  produtoImagemUrl?: string | null;
  quantidade: number;
  precoUnitario: number;
  subtotal: number;
};

export type PedidoComItensDetalhado = {
  pedido: Pedido;
  itens: ItemPedidoDetalhado[];
  total: number;
};

// Etapa 4 (Devoluções) — corpo de POST /pedidos/meus/:id/devolucoes. Só
// item e quantidade: preço, usuário e status são decididos pelo backend
// (ver backend-sensora/src/devolucoes/dto/create-devolucao.dto.ts).
export type SolicitarDevolucaoPayload = {
  motivo: string;
  descricao?: string;
  itens: { itemPedidoId: number; quantidade: number }[];
};

// Etapa 5 (Evidências) — foto da devolução. `url` é assinada e expira em
// poucos minutos: serve para exibir agora, não para guardar.
export type EvidenciaDevolucao = {
  id: number;
  url: string;
  criadoEm: string;
};

// Etapa 8 — o que o cliente vê da logística reversa (só depois de gerada;
// nunca o id no Melhor Envio, o custo nem a situação crua do provedor).
// codigoDevolucao: o código que ele apresenta nos Correios (pode chegar um
// pouco depois); codigoRastreio: rastreio do objeto, quando houver.
export type EnvioDevolucaoCliente = {
  transportadora: string;
  servico: string;
  codigoDevolucao: string | null;
  codigoRastreio: string | null;
  postadaEm: string | null;
};

// Resposta de POST /pedidos/meus/:id/devolucoes
// (backend-sensora/src/devolucoes/entities/devolucao.entity.ts).
export type Devolucao = {
  id: number;
  pedidoId: number;
  status: string;
  motivo: string;
  descricao: string | null;
  solicitadaEm: string;
  analisadaEm: string | null;
  itens: {
    id: number;
    itemPedidoId: number;
    quantidade: number;
    precoUnitario: number;
  }[];
  evidencias: EvidenciaDevolucao[];
  envio: EnvioDevolucaoCliente | null;
};

// Etapa 6 — resposta de GET /pedidos/meus/:id/devolucoes: histórico do
// pedido (mais recentes primeiro) e o saldo de cada item, calculado no
// backend (o frontend não recalcula).
export type DevolucoesDoPedido = {
  devolucoes: Devolucao[];
  itensDisponiveis: { itemPedidoId: number; quantidadeDisponivel: number }[];
};

// Rótulos em português dos status da devolução (o enum fica no backend,
// StatusDevolucao). Usado pela tela do cliente e pelo Workspace-X.
export const ROTULOS_STATUS_DEVOLUCAO: Record<string, string> = {
  SOLICITADA: "Solicitada",
  EM_ANALISE: "Em análise",
  APROVADA: "Aprovada",
  RECUSADA: "Recusada",
  AGUARDANDO_ENVIO: "Aguardando envio",
  ENVIADA: "Enviada",
  RECEBIDA: "Recebida",
  EM_CONFERENCIA: "Em conferência",
  CONCLUIDA: "Concluída",
  CANCELADA: "Cancelada",
};

// Etapa 7 — cor do Badge de cada status no Workspace-X (mesmos tons de
// components/ui/Badge.tsx). Aguardando análise = warning.
export const TOM_STATUS_DEVOLUCAO: Record<
  string,
  "neutral" | "success" | "warning" | "danger" | "info"
> = {
  SOLICITADA: "warning",
  EM_ANALISE: "warning",
  APROVADA: "success",
  RECUSADA: "danger",
  AGUARDANDO_ENVIO: "info",
  ENVIADA: "info",
  RECEBIDA: "info",
  EM_CONFERENCIA: "info",
  CONCLUIDA: "success",
  CANCELADA: "neutral",
};

// Etapa 7 — fila do Admin (GET /admin/devolucoes).
export type DevolucaoResumoAdmin = {
  id: number;
  pedidoId: number;
  pedidoNumero: string;
  clienteNome: string | null;
  clienteEmail: string | null;
  status: string;
  solicitadaEm: string;
  analisadaEm: string | null;
  quantidadeItens: number;
  quantidadeFotos: number;
};

// Etapa 7 — detalhe para análise (GET /admin/devolucoes/:id).
export type DevolucaoAnalise = {
  id: number;
  status: string;
  motivo: string;
  descricao: string | null;
  solicitadaEm: string;
  analisadaEm: string | null;
  observacaoAnalise: string | null;
  analisadoPorNome: string | null;
  recebidaEm: string | null;
  pedido: {
    id: number;
    numero: string;
    data: string;
    status: StatusPedido;
    statusEnvio: StatusEnvio;
    enviadoEm: string | null;
    total: number;
  };
  cliente: { nome: string | null; email: string | null };
  itens: {
    id: number;
    itemPedidoId: number;
    produtoNome: string;
    quantidade: number;
    quantidadeComprada: number;
    precoUnitario: number;
  }[];
  evidencias: EvidenciaDevolucao[];
  envio: EnvioDevolucaoAdmin | null;
};

// Etapa 8 — logística da devolução vista pelo ADMIN. compradaEm/geradaEm
// nulos mostram em que passo uma geração interrompida parou.
export type EnvioDevolucaoAdmin = {
  servicoId: number;
  transportadora: string;
  servico: string;
  custo: number;
  compradaEm: string | null;
  geradaEm: string | null;
  codigoDevolucao: string | null;
  codigoRastreio: string | null;
  postadaEm: string | null;
  situacaoRastreio: string | null;
  rastreioAtualizadoEm: string | null;
};

// Etapa 8 — opção de frete da devolução (GET /admin/devolucoes/:id/frete-devolucao).
export type OpcaoFreteDevolucao = {
  id: number;
  transportadora: string;
  servico: string;
  preco: number;
  prazoDias: number;
};

// Etapa 8.1 (HIGH-01 — preço arbitrário de ItemPedido) — `precoUnitario`
// removido deste payload de propósito: o backend (CreateItemPedidoDto) não
// whitelist mais este campo; o preço é sempre derivado do Produto real
// (ItensPedidoService), nunca aceito do cliente.
export type CreateItemPedidoPayload = {
  pedidoId: number;
  produtoId: number;
  quantidade: number;
};

export type UpdateItemPedidoPayload = Partial<CreateItemPedidoPayload>;

export type Usuario = {
  id: number;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  // Etapa 6.4 (Confirmação de e-mail) — só leitura/exibição no frontend;
  // quem decide de verdade continua sendo o backend (checkout consulta o
  // estado real no banco a cada tentativa, nunca confia neste valor vindo
  // daqui). Ver backend/src/usuarios/entities/usuario.entity.ts.
  emailVerificado: boolean;
  // Etapa "Dados do Cliente / Cadastro" — ambos opcionais/nuláveis, sempre
  // normalizados (só dígitos, sem máscara) quando presentes. `null` = nunca
  // preenchido.
  cpf: string | null;
  telefone: string | null;
  // MÉDIO-3 — troca de e-mail aguardando confirmação (devolvido pelo
  // backend só enquanto o link vale). `email` continua sendo o oficial até
  // a confirmação.
  emailPendente?: string | null;
};

// Fase B (Admin/Clientes reais) — espelha backend/src/usuarios/entities/
// cliente-detalhado.entity.ts (GET /usuarios/:id/detalhes). `pedidos` é um
// resumo (id/numero/data/status/total), não o Pedido completo — a tela de
// detalhe do cliente só precisa do suficiente para listar e linkar para
// /workspace-x/pedidos/[id], que já mostra tudo o mais.
export type PedidoResumoCliente = {
  id: number;
  numero: string;
  data: string;
  status: StatusPedido;
  total: number;
  itens: ItemResumoPedidoCliente[];
};

export type ItemResumoPedidoCliente = {
  produtoNome: string;
  quantidade: number;
  subtotal: number;
};

export type ProdutoCompradoCliente = {
  produtoNome: string;
  quantidadeTotal: number;
  valorTotal: number;
};

export type ResumoPedidosCliente = {
  quantidadePedidos: number;
  totalComprado: number;
  ultimoPedidoEm: string | null;
};

export type ClienteDetalhado = {
  id: number;
  nome: string;
  email: string;
  cpf: string | null;
  telefone: string | null;
  ativo: boolean;
  emailVerificado: boolean;
  enderecos: Endereco[];
  pedidos: PedidoResumoCliente[];
  produtosComprados: ProdutoCompradoCliente[];
  resumo: ResumoPedidosCliente;
};

export type ClienteListagem = {
  id: number;
  nome: string;
  email: string;
  cpf: string | null;
  telefone: string | null;
  ativo: boolean;
  emailVerificado: boolean;
  resumo: ResumoPedidosCliente;
  ultimosPedidos: PedidoResumoCliente[];
  pedidos: PedidoResumoCliente[];
  produtosComprados: ProdutoCompradoCliente[];
};

// Vistoria do Dashboard operacional (Admin) — espelha
// backend/src/dashboard/entities/dashboard-resumo.entity.ts (GET
// /dashboard/resumo). Substitui o que app/workspace-x/page.tsx antes
// calculava sozinho a partir de listarPedidos()/listarProdutos()/
// listarCategorias() completos — o backend agora agrega (count/groupBy) e
// devolve só os números prontos, nenhuma linha crua de Pedido/Produto sai
// por aqui.
export type ResumoPedidosDashboard = {
  total: number;
  pagos: number;
  porStatus: Record<StatusPedido, number>;
};

export type ResumoProdutosDashboard = {
  total: number;
  ativos: number;
  semEstoque: number;
  estoqueBaixo: number;
};

export type ResumoCategoriasDashboard = {
  total: number;
};

// Clientes reais (Usuario com perfil CLIENTE) — nunca o model `Cliente`
// legado (ver type Cliente/services/clientes.ts, CRUD desconectado de
// Pedido/Usuario).
export type ResumoClientesDashboard = {
  total: number;
  ativos: number;
};

export type DashboardResumo = {
  faturamento: number;
  pedidos: ResumoPedidosDashboard;
  produtos: ResumoProdutosDashboard;
  categorias: ResumoCategoriasDashboard;
  clientes: ResumoClientesDashboard;
};

export type ResumoDiaFaturamento = {
  dia: string;
  faturamento: number;
  pedidosPagos: number;
};

export type TopProdutoMes = {
  produtoId: number;
  nome: string;
  quantidade: number;
  faturamento: number;
};

export type ResumoMesPeriodo = {
  ano: number;
  mes: number;
  label: string;
  faturamento: number;
  frete: number;
  pedidos: ResumoPedidosDashboard;
  ticketMedio: number;
  clientesUnicos: number;
  valorReembolsado: number;
  porDia: ResumoDiaFaturamento[];
  topProdutos: TopProdutoMes[];
};

export type VariacaoResumoMensal = {
  faturamento: number | null;
  pedidosPagos: number | null;
  ticketMedio: number | null;
};

export type DashboardResumoMensal = {
  periodo: ResumoMesPeriodo;
  comparacao: ResumoMesPeriodo;
  variacao: VariacaoResumoMensal;
};

// Vistoria de Alertas Operacionais (Admin) — espelha
// backend/src/alertas/entities/alerta.entity.ts (GET /alertas). Lista
// SEMPRE só os problemas realmente em aberto (backend nunca inclui um item
// com quantidade 0) — lista vazia é o estado normal ("sem alertas"), não um
// erro. `link` é sempre uma rota base do Admin (nunca query string — ver
// comentário em backend/src/alertas/constants/alertas.constants.ts).
export type AlertaTipo =
  | "ESTOQUE_BAIXO"
  | "REEMBOLSO_SOLICITADO"
  | "PEDIDO_AGUARDANDO_ENVIO"
  | "MELHOR_ENVIO_DESCONECTADO"
  | "DEVOLUCAO_SOLICITADA"
  | "PEDIDO_NOVO"
  | "SUPORTE_ABERTO"
  | "AVALIACAO_PENDENTE";

export type AlertaSeveridade = "info" | "warning" | "danger";

export type Alerta = {
  tipo: AlertaTipo;
  severidade: AlertaSeveridade;
  titulo: string;
  quantidade: number;
  link: string;
};

// Etapa 6.4 (Confirmação de e-mail) — espelha VerifyEmailDto/
// ResendVerificationDto (backend/src/auth/dto).
export type VerifyEmailPayload = {
  token: string;
};

export type ResendVerificationPayload = {
  email: string;
};

// Etapa 8.0 (Finalização do e-mail/Resend) — espelham ForgotPasswordDto/
// ResetPasswordDto (backend/src/auth/dto). Antes desta etapa não existia
// nenhum consumidor frontend para POST /auth/forgot-password e
// POST /auth/reset-password, mesmo já existindo o link "Esqueci minha
// senha" (ROUTES.FORGOT_PASSWORD) e o e-mail enviado pelo backend apontando
// para ROUTES.RESET_PASSWORD — ambas as rotas não tinham página.
export type ForgotPasswordPayload = {
  email: string;
};

export type ResetPasswordPayload = {
  token: string;
  novaSenha: string;
};

// Etapa 3 (Minha Conta / Dados Pessoais) + Etapa "Dados do Cliente /
// Cadastro" (cpf/telefone) — espelha AtualizarMeusDadosDto (backend/src/
// usuarios/dto/atualizar-meus-dados.dto.ts). Whitelist restrita de
// propósito: nunca perfil/ativo/senha/id — ver GET/PUT /usuarios/me em
// services/conta.ts. cpf/telefone opcionais: omitir o campo não altera o
// valor já salvo; string vazia ("") limpa o campo (ver
// UsuariosService.atualizarMeusDados, backend).
export type AtualizarMeusDadosPayload = {
  nome: string;
  email: string;
  cpf?: string;
  telefone?: string;
  // Só quando o e-mail muda (exigida pelo backend nesse caso).
  senhaAtual?: string;
};

// Etapa 3 (Minha Conta / Segurança) — espelha AlterarMinhaSenhaDto
// (backend/src/auth/dto/change-password.dto.ts).
export type AlterarMinhaSenhaPayload = {
  senhaAtual: string;
  novaSenha: string;
};

export type MessageResponse = {
  message: string;
};

// Etapa "Dados do Cliente / Cadastro" (fechamento administrativo) — cpf/
// telefone opcionais, mesmo contrato de AtualizarMeusDadosPayload: omitir o
// campo não altera o valor já salvo (edição); string vazia limpa o campo.
export type CreateUsuarioPayload = {
  nome: string;
  email: string;
  senha: string;
  perfil: PerfilUsuario;
  ativo?: boolean;
  cpf?: string;
  telefone?: string;
};

export type UpdateUsuarioPayload = Partial<CreateUsuarioPayload>;

// Ocorrências de negócio (GET /admin/ocorrencias, só ADMIN) — mesmo
// contrato de backend-sensora/src/ocorrencias/entities/ocorrencia.entity.ts.
// Retenção de 30 dias no backend.
export const ROTULOS_TIPO_OCORRENCIA: Record<string, string> = {
  CHECKOUT: "Checkout",
  PAGAMENTO: "Pagamento",
  REEMBOLSO: "Reembolso",
  DEVOLUCAO: "Devolução",
};

export const ROTULOS_RESULTADO_OCORRENCIA: Record<string, string> = {
  SUCESSO: "Sucesso",
  FALHA: "Falha",
  ALERTA: "Alerta",
  INFO: "Info",
};

export const TOM_RESULTADO_OCORRENCIA: Record<
  string,
  "neutral" | "success" | "warning" | "danger" | "info"
> = {
  SUCESSO: "success",
  FALHA: "danger",
  ALERTA: "warning",
  INFO: "info",
};

export type DetalhesOcorrencia = {
  produtoId?: number;
  produtoNome?: string;
  quantidadePedida?: number;
  quantidadeDisponivel?: number;
  unidadesDevolvidas?: number;
  evento?: string;
  statusAnterior?: string;
  statusAtual?: string;
  asaasCode?: string;
  asaasDescription?: string;
};

export type Ocorrencia = {
  id: number;
  criadoEm: string;
  tipo: string;
  resultado: string;
  codigo: string;
  etapa: string;
  mensagem: string;
  usuarioId: number | null;
  cliente: { nome: string; email: string } | null;
  pedidoId: number | null;
  devolucaoId: number | null;
  pedidoNumero: string | null;
  valor: number | null;
  gateway: string | null;
  referenciaExterna: string | null;
  detalhes: DetalhesOcorrencia | null;
};

export type PaginaOcorrencias = {
  items: Ocorrencia[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type FiltrosOcorrencias = {
  page?: number;
  tipo?: string;
  resultado?: string;
};

// Suporte ao cliente (POST /suporte e /admin/suporte). A resposta ao
// cliente é sempre por e-mail, fora do sistema.
export type StatusSolicitacaoSuporte = "ABERTA" | "EM_ATENDIMENTO" | "RESOLVIDA";

export const ROTULOS_STATUS_SUPORTE: Record<StatusSolicitacaoSuporte, string> = {
  ABERTA: "Aberta",
  EM_ATENDIMENTO: "Em atendimento",
  RESOLVIDA: "Resolvida",
};

// Do que trata a solicitação (backend: CategoriaSuporte, com os mesmos
// rótulos em ROTULOS_CATEGORIA_SUPORTE — mantenha os dois iguais).
export type CategoriaSuporte =
  | "PRODUTO"
  | "PEDIDO_ENTREGA"
  | "TROCA_DEVOLUCAO"
  | "PAGAMENTO"
  | "CONTA"
  | "OUTRO";

export const ROTULOS_CATEGORIA_SUPORTE: Record<CategoriaSuporte, string> = {
  PRODUTO: "Dúvida sobre produto",
  PEDIDO_ENTREGA: "Pedido e entrega",
  TROCA_DEVOLUCAO: "Troca ou devolução",
  PAGAMENTO: "Pagamento",
  CONTA: "Minha conta",
  OUTRO: "Outro assunto",
};

export type CriarSolicitacaoSuportePayload = {
  categoria: CategoriaSuporte;
  assunto: string;
  mensagem: string;
};

export type SolicitacaoSuporteCriada = {
  id: number;
  categoria: CategoriaSuporte;
  assunto: string;
  status: StatusSolicitacaoSuporte;
  criadaEm: string;
};

// GET /suporte: os chamados do próprio cliente ("Seus chamados").
export type SolicitacaoSuporteDoCliente = SolicitacaoSuporteCriada & {
  atualizadaEm: string;
};

export type SolicitacaoSuporteResumo = {
  id: number;
  nome: string;
  email: string;
  categoria: CategoriaSuporte;
  assunto: string;
  status: StatusSolicitacaoSuporte;
  criadaEm: string;
  atualizadaEm: string;
};

export type SolicitacaoSuporteDetalhe = SolicitacaoSuporteResumo & {
  usuarioId: number;
  mensagem: string;
};

export type PaginaSolicitacoesSuporte = {
  items: SolicitacaoSuporteResumo[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

// Avaliações de produto (backend: src/avaliacoes). Só aparecem na loja
// depois de aprovadas no Admin; editar volta para PENDENTE.
export type StatusAvaliacao = "PENDENTE" | "APROVADA" | "RECUSADA";

export type AvaliacaoDoCliente = {
  produtoId: number;
  nota: number;
  comentario: string | null;
  status: StatusAvaliacao;
  atualizadaEm: string;
};

// GET /avaliacoes/pedido/:id — a partir de quando dá para avaliar (data
// prevista de entrega; null = pedido ainda não pago/enviado).
export type AvaliacoesDoPedido = {
  liberadaEm: string | null;
  avaliacoes: AvaliacaoDoCliente[];
};

export type AvaliacaoPublica = {
  id: number;
  nomeExibicao: string;
  nota: number;
  comentario: string | null;
  criadaEm: string;
};

export type ResumoAvaliacoes = {
  media: number | null;
  total: number;
  avaliacoes: AvaliacaoPublica[];
};

export type AvaliacaoAdmin = {
  id: number;
  produtoId: number;
  produtoNome: string;
  produtoSlug: string;
  pedidoId: number;
  pedidoNumero: string;
  nomeExibicao: string;
  clienteEmail: string | null;
  nota: number;
  comentario: string | null;
  status: StatusAvaliacao;
  criadaEm: string;
  atualizadaEm: string;
};

export type TipoDescontoCupom = "PERCENTUAL" | "FIXO";
export type PublicoCupom = "TODOS" | "NOVOS_CLIENTES" | "USUARIOS";

export type CupomCliente = {
  id: number;
  nome: string;
  email: string;
};

export type Cupom = {
  id: number;
  codigo: string;
  mensagem: string;
  tipoDesconto: TipoDescontoCupom;
  valor: number;
  publico: PublicoCupom;
  ativo: boolean;
  mostrarNoTopo: boolean;
  valorMinimo: number | null;
  limiteUsos: number | null;
  usos: number;
  inicioEm: string | null;
  fimEm: string | null;
  usuarios: CupomCliente[];
};

export type SalvarCupomPayload = {
  codigo: string;
  mensagem: string;
  tipoDesconto: TipoDescontoCupom;
  valor: number;
  publico: PublicoCupom;
  usuarioIds: number[];
  ativo: boolean;
  mostrarNoTopo: boolean;
  valorMinimo: number | null;
  limiteUsos: number | null;
  inicioEm: string | null;
  fimEm: string | null;
};

export type FaixaCupom = {
  codigo: string;
  mensagem: string;
  tipoDesconto: TipoDescontoCupom;
  valor: number;
};

export type CupomAplicado = {
  cupomId: number;
  codigo: string;
  desconto: number;
  mensagem: string;
};
