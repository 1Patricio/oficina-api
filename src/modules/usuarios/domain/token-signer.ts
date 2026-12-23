export abstract class TokenSigner {
  abstract sign(usuarioId: string): Promise<string>
}
