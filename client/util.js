
export function nextPage(current) {
  switch (current) {
    case "one": {
      return "/two"
    }
    case "two": {
      return "/three"
    }
    case "three": {
      return "/one"
    }
    case "enter-email": {
      return "/enter-password"
    }
    default:
      throw new Error("Invalid current page")
  }
}