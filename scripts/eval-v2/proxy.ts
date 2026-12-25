/**
 * The network block for Eval v2 writers: a loopback proxy that refuses every public OnCo surface, and the check that
 * whichever proxy a run uses really does refuse them.
 *
 * The proxy never decrypts anything. It decides on the host name of each CONNECT or plain HTTP request. Three limits:
 * it stops only a client that uses it, a provider's own server-side search never passes through it, and a mirror under
 * another name is not recognised. The ledger check on every tool input and result URL covers the last two in part.
 */
import { createServer, request, type IncomingMessage } from "node:http";
import { connect, isIP, type AddressInfo, type Socket } from "node:net";
import { BLOCKED_HOSTS } from "./parity";

/** GitHub holds the public repository, so its pages, API and raw files are refused along with the sites. */
export const PROXY_BLOCKED_HOSTS = [...BLOCKED_HOSTS, "github.com", "githubusercontent.com", "github.io"] as const;

/** Subdomains count, and so do upper case and a trailing dot. A bare address or this computer would dodge the names. */
export function proxyRefuses(host: string): boolean {
  const name = host.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.+$/, "");
  if (!name || isIP(name) || name === "localhost" || name.endsWith(".localhost")) return true;
  return PROXY_BLOCKED_HOSTS.some((h) => name === h || name.endsWith(`.${h}`));
}

export interface ProxyEvent {
  at: string;
  host: string;
  refused: boolean;
}

export interface BlockingProxy {
  url: string;
  /** Every host asked for, so a run can be audited afterwards. */
  events: ProxyEvent[];
  close(): Promise<void>;
}

type Dial = (port: number, host: string) => Socket;

/** `dial` opens the onward connection; tests replace it so that nothing leaves the computer. */
export async function startBlockingProxy({ dial = connect as Dial }: { dial?: Dial } = {}): Promise<BlockingProxy> {
  const events: ProxyEvent[] = [];
  const sockets = new Set<Socket>();
  const allowed = (host: string) => {
    const refused = proxyRefuses(host);
    events.push({ at: new Date().toISOString(), host, refused });
    return !refused;
  };
  const parse = (url: string) => {
    try {
      return new URL(url);
    } catch {
      return null;
    }
  };

  const server = createServer((req, res) => {
    const target = parse(req.url ?? "");
    if (target?.protocol !== "http:" || !allowed(target.hostname)) return void res.writeHead(403).end("refused by the eval proxy\n");
    const port = Number(target.port || 80);
    // The Host header has to name the host that was checked, or a shared server could be asked for a blocked site.
    const onward = request(
      { method: req.method, path: `${target.pathname}${target.search}`, headers: { ...req.headers, host: target.host }, createConnection: () => dial(port, target.hostname) },
      (reply: IncomingMessage) => {
        res.writeHead(reply.statusCode ?? 502, reply.headers);
        reply.pipe(res);
      },
    );
    onward.on("error", () => (res.headersSent ? res.destroy() : res.writeHead(502).end()));
    req.pipe(onward);
  });
  server.on("connect", (req: IncomingMessage, client: Socket, head: Buffer) => {
    client.on("error", () => client.destroy());
    const target = parse(`http://${req.url}`);
    if (!target || !allowed(target.hostname)) return void client.end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
    const onward = dial(Number(target.port || 80), target.hostname);
    sockets.add(onward);
    onward.on("close", () => {
      sockets.delete(onward);
      client.destroy();
    });
    onward.on("error", () => client.end("HTTP/1.1 502 Bad Gateway\r\nConnection: close\r\n\r\n"));
    client.on("close", () => onward.destroy());
    onward.once("connect", () => {
      client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
      if (head.length) onward.write(head);
      onward.pipe(client);
      client.pipe(onward);
    });
  });
  server.on("connection", (socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
  });
  await new Promise<void>((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve));
  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    events,
    close: () =>
      new Promise((resolve) => {
        server.close(() => resolve());
        for (const socket of sockets) socket.destroy();
      }),
  };
}

function ask(proxy: URL, method: "CONNECT" | "GET", host: string, timeoutMs: number): Promise<number | string> {
  return new Promise((resolve) => {
    const req = request({ host: proxy.hostname, port: proxy.port || 80, method, path: method === "CONNECT" ? `${host}:443` : `http://${host}/`, headers: { host }, agent: false });
    const done = (answer: number | string) => {
      resolve(answer);
      req.destroy();
    };
    req.setTimeout(timeoutMs, () => done("no reply"));
    req.on("connect", (res) => done(res.statusCode ?? "no status"));
    req.on("response", (res) => done(res.statusCode ?? "no status"));
    req.on("error", (error: NodeJS.ErrnoException) => done(error.code ?? error.message));
    req.end();
  });
}

/**
 * Throws unless the proxy answers 403 for every blocked host, by CONNECT and by plain HTTP. A dead proxy, a gateway
 * error or a login demand is not a refusal: any of those can turn into access later in the run.
 */
export async function verifyProxy(proxyUrl: string, timeoutMs = 5000): Promise<void> {
  const proxy = URL.canParse(proxyUrl) ? new URL(proxyUrl) : null;
  if (proxy?.protocol !== "http:") throw new Error("the blocking proxy must be an http:// URL");
  const hosts = PROXY_BLOCKED_HOSTS.flatMap((h) => [h, `www.${h}`, h.toUpperCase(), `${h}.`]);
  const answers = await Promise.all(
    hosts.flatMap((host) => (["CONNECT", "GET"] as const).map(async (method) => ({ host, method, answer: await ask(proxy, method, host, timeoutMs) }))),
  );
  const open = answers.filter((a) => a.answer !== 403);
  if (open.length) {
    throw new Error(`the proxy at ${proxy.host} does not refuse every public OnCo host: ${open.slice(0, 4).map((a) => `${a.method} ${a.host} gave ${a.answer}`).join("; ")}`);
  }
}
