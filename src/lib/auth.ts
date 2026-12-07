interface TokenPayload {
  id?: string;
  _id?: string;
}

/** Read the user id out of the JWT we get back from /auth/signin. */
export function userIdFromToken(token: string): string {
  try {
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))
    ) as TokenPayload;
    return payload.id || payload._id || "";
  } catch {
    return "";
  }
}
