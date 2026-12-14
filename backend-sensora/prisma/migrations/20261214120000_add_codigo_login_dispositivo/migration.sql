-- CreateTable
CREATE TABLE "CodigoLogin" (
    "id" SERIAL NOT NULL,
    "desafioId" TEXT NOT NULL,
    "codigoHash" TEXT NOT NULL,
    "usuarioId" INTEGER NOT NULL,
    "tentativas" INTEGER NOT NULL DEFAULT 0,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CodigoLogin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DispositivoConfiavel" (
    "id" SERIAL NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "usuarioId" INTEGER NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DispositivoConfiavel_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CodigoLogin_desafioId_key" ON "CodigoLogin"("desafioId");

-- CreateIndex
CREATE UNIQUE INDEX "DispositivoConfiavel_tokenHash_key" ON "DispositivoConfiavel"("tokenHash");

-- AddForeignKey
ALTER TABLE "CodigoLogin" ADD CONSTRAINT "CodigoLogin_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DispositivoConfiavel" ADD CONSTRAINT "DispositivoConfiavel_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

