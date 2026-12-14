export class AuthToken {
  access_token: string;
  refresh_token: string;
}

// Login em aparelho novo: ainda não há sessão, falta o código do e-mail.
export class CodigoNecessario {
  desafioId: string;
}

export class AuthTokenComDispositivo extends AuthToken {
  dispositivo_token: string;
}
