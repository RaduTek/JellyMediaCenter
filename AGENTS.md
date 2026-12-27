# Jelly Media Center

A Jellyfin web client in the style of Windows Media Center. The "Code" section of `README.md`
describes the folders.

## Code style

Code is laid out to be read. Lines are not at a premium: when in doubt, use more of them.

After every change run `npm run format`, then `npm run lint` and `npm run typecheck`. The first two
take care of the rules marked with a star; the others are up to whoever writes the code.

### Layout

- \* 4 spaces, at most 100 columns, single quotes. This includes CSS, HTML and SVG (SVG by hand).
- \* Every `if`, `else`, `for` and `while` has braces and a body on lines of its own, even when it is
  a single `return` or `continue`.
- \* One statement per line.
- \* A blank line before and after blocks and statements that span lines, and before `return`
  and `throw`. Beyond that, separate the steps of a function with blank lines.
- \* Comments fit in 100 columns too. They go above the code they explain, not behind a closing brace.

### One thing at a time

- \* No nested ternaries. Use `if`/`else`, a `switch` or a small function. A single ternary is for
  choosing between two short values.
- \* No comma expressions, no chained assignment (`a = b = c`), no assignment inside a condition or as
  the value of an arrow function.
- No side effects hidden in an expression: write `if (ready) { start(); }`, not `ready && start()`.
  In JSX `&&` is fine for showing something or not.
- Do not swap or assign unrelated variables through arrays (`[a, b] = [1, 2]`).

### Do not inline too much

- Give intermediate values a name instead of nesting calls or conditions. A condition with more than
  two parts usually deserves one.
- Pull objects and arrays of more than a few lines out of calls and JSX props into a `const`.
- An event handler that does more than one thing is a named function above the `return`, not an
  arrow function in the JSX.
- Do not build arrays with conditional spreads that span lines. Build the entries first, then put
  them together.
- When a piece of JSX inside a loop or a condition grows beyond a few elements, make it a component
  in its own file.

### Example

```ts
// Hard to read
for (const [k, v] of Object.entries(query)) if (v !== undefined) url.searchParams.set(k, String(v));
if (!res.ok) throw new ApiError(res.status, res.status === 401 ? 'Sign in again.' : await res.text());

// Good
for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) {
        url.searchParams.set(key, String(value));
    }
}

if (res.status === 401) {
    throw new ApiError(res.status, 'Sign in again.');
}

if (!res.ok) {
    const message = await res.text();

    throw new ApiError(res.status, message);
}
```

## Structure

- One component or page per file, with its CSS next to it. SVGs are files in `src/icons/svg`.
- `api`, `player`, `input` and `lib` do not import from `components` or `pages`, and pages do not
  import from each other.
- Components do not import CSS. New stylesheets are added to `src/styles/index.css`, where the order
  matters.
- `--u` in CSS, and `u()` and `unit()` in `src/lib/unit.ts`, stand for one pixel of the original's
  1366 x 768 layout. Use them for every measure taken from it.
