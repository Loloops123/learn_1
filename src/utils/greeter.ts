export function greet(name:string = "backend", salutation:string = "Hello"):string {
  return `${salutation}, ${name}!`;
}