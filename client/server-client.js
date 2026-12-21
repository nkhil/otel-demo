
export class BackendClient {
  static ENDPOINT = "http://localhost:4001"

  static async checkEmail() {
    const res = await fetch(`${this.ENDPOINT}/check-email`, { method: "POST" });
    return res;
  }

  static async checkPassword() {
    const res = await fetch(`${this.ENDPOINT}/check-password`, { method: "POST" });
    return res;
  }

  static async verifyCode() {
    const res = await fetch(`${this.ENDPOINT}/verify-code`, { method: "POST" });
    return res;
  }
}

