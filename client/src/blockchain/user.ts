export function getCurrentUser() {
  return localStorage.getItem("user") || "alice";
}

export function setCurrentUser(name: string) {
  localStorage.setItem("user", name);
}