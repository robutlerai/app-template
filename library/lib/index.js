// The library's entry. Apps that pin a release import it as `@my-library/index.js`.
// Modules reach each other by relative path (`./util.js`) and carry no `?v=` cache key.
export function greet(name) {
  return `Hello, ${name}`;
}
