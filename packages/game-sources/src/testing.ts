/** Подменный fetch для тестов: отвечает по совпадению начала URL. */
export function mockFetch(
  routes: Record<string, () => Response>,
): typeof fetch & { calls: string[] } {
  const calls: string[] = [];
  const fn = (async (input: string | URL | Request) => {
    const url = String(input instanceof Request ? input.url : input);
    calls.push(url);
    const route = Object.entries(routes).find(([prefix]) => url.startsWith(prefix));
    return route ? route[1]() : new Response('not found', { status: 404 });
  }) as typeof fetch & { calls: string[] };
  fn.calls = calls;
  return fn;
}

export const json = (data: unknown) => () => Response.json(data);
