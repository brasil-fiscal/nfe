import { NFeError } from '@nfe/shared/errors/NFeError';

export type XmlNode = {
  readonly name: string;
  readonly attributes: Readonly<Record<string, string>>;
  readonly children: readonly XmlNode[];
  readonly text: string;
};

type MutableXmlNode = {
  name: string;
  attributes: Record<string, string>;
  children: MutableXmlNode[];
  textParts: string[];
};

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'"
};

/**
 * Decodifica entidades XML padrao e referencias numericas (decimal e hexadecimal).
 */
export function unescapeXml(value: string): string {
  if (!value.includes('&')) return value;

  return value.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (full, entity: string) => {
    if (entity.startsWith('#x') || entity.startsWith('#X')) {
      const code = Number.parseInt(entity.slice(2), 16);
      return Number.isNaN(code) ? full : String.fromCodePoint(code);
    }
    if (entity.startsWith('#')) {
      const code = Number.parseInt(entity.slice(1), 10);
      return Number.isNaN(code) ? full : String.fromCodePoint(code);
    }
    return NAMED_ENTITIES[entity] ?? full;
  });
}

function stripNamespace(rawName: string): string {
  const idx = rawName.indexOf(':');
  return idx >= 0 ? rawName.slice(idx + 1) : rawName;
}

function parseAttributes(rawAttrs: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  let match: RegExpExecArray | null;

  while ((match = attrRegex.exec(rawAttrs)) !== null) {
    const rawKey = match[1];
    const key = rawKey.includes(':') ? rawKey.slice(rawKey.indexOf(':') + 1) : rawKey;
    const rawVal = match[2] !== undefined ? match[2] : (match[3] ?? '');
    attrs[key] = unescapeXml(rawVal);
  }

  return attrs;
}

function freezeNode(node: MutableXmlNode): XmlNode {
  return {
    name: node.name,
    attributes: node.attributes,
    children: node.children.map(freezeNode),
    text: node.textParts.join('').trim()
  };
}

/**
 * Parser XML leve sem dependencias externas (stack-based).
 * Suporta namespaces, CDATA, comentarios, tags self-closing e entidades XML.
 */
export function parseXmlDocument(xml: string): XmlNode {
  if (!xml || typeof xml !== 'string') {
    throw new NFeError('XML invalido: conteudo vazio');
  }

  const cleaned = xml
    .replace(/^\uFEFF/, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim();

  if (!cleaned) {
    throw new NFeError('XML invalido: conteudo vazio');
  }

  const stack: MutableXmlNode[] = [];
  let root: MutableXmlNode | undefined;
  let pos = 0;
  const len = cleaned.length;

  while (pos < len) {
    const lt = cleaned.indexOf('<', pos);

    if (lt === -1) {
      if (stack.length > 0) {
        stack[stack.length - 1].textParts.push(unescapeXml(cleaned.slice(pos)));
      }
      break;
    }

    if (lt > pos && stack.length > 0) {
      stack[stack.length - 1].textParts.push(unescapeXml(cleaned.slice(pos, lt)));
    }

    // CDATA
    if (cleaned.startsWith('<![CDATA[', lt)) {
      const endCdata = cleaned.indexOf(']]>', lt + 9);
      if (endCdata === -1) {
        throw new NFeError('XML invalido: bloco CDATA nao fechado');
      }
      if (stack.length > 0) {
        stack[stack.length - 1].textParts.push(cleaned.slice(lt + 9, endCdata));
      }
      pos = endCdata + 3;
      continue;
    }

    // Declaracao <?xml ...?> ou instrucao de processamento
    if (cleaned.startsWith('<?', lt)) {
      const endPi = cleaned.indexOf('?>', lt + 2);
      if (endPi === -1) {
        throw new NFeError('XML invalido: declaracao nao fechada');
      }
      pos = endPi + 2;
      continue;
    }

    // DOCTYPE ou outras declaracoes <! ... >
    if (cleaned.startsWith('<!', lt)) {
      const endDecl = cleaned.indexOf('>', lt + 2);
      if (endDecl === -1) {
        throw new NFeError('XML invalido: declaracao nao fechada');
      }
      pos = endDecl + 1;
      continue;
    }

    const gt = cleaned.indexOf('>', lt + 1);
    if (gt === -1) {
      throw new NFeError('XML invalido: tag nao fechada');
    }

    const inner = cleaned.slice(lt + 1, gt).trim();
    pos = gt + 1;

    // Tag de fechamento </tag>
    if (inner.startsWith('/')) {
      const closeName = stripNamespace(inner.slice(1).trim());
      if (stack.length === 0) {
        throw new NFeError(`XML invalido: tag de fechamento inesperada </${closeName}>`);
      }
      const top = stack.pop()!;
      if (top.name !== closeName) {
        throw new NFeError(
          `XML invalido: esperado fechamento </${top.name}> mas encontrado </${closeName}>`
        );
      }
      continue;
    }

    // Tag de abertura <tag ...> ou self-closing <tag .../>
    const selfClosing = inner.endsWith('/');
    const body = selfClosing ? inner.slice(0, -1).trim() : inner;
    const spaceIdx = body.search(/\s/);
    const rawTagName = spaceIdx === -1 ? body : body.slice(0, spaceIdx);
    const rawAttrs = spaceIdx === -1 ? '' : body.slice(spaceIdx + 1);

    const node: MutableXmlNode = {
      name: stripNamespace(rawTagName),
      attributes: rawAttrs ? parseAttributes(rawAttrs) : {},
      children: [],
      textParts: []
    };

    if (stack.length > 0) {
      stack[stack.length - 1].children.push(node);
    } else if (!root) {
      root = node;
    }

    if (!selfClosing) {
      stack.push(node);
    }
  }

  if (stack.length > 0) {
    throw new NFeError(`XML invalido: tag <${stack[stack.length - 1].name}> nao fechada`);
  }

  if (!root) {
    throw new NFeError('XML invalido: nenhum elemento raiz encontrado');
  }

  return freezeNode(root);
}

/** Retorna o primeiro filho direto com o nome informado. */
export function child(node: XmlNode | undefined, name: string): XmlNode | undefined {
  if (!node) return undefined;
  return node.children.find((c) => c.name === name);
}

/** Retorna todos os filhos diretos com o nome informado. */
export function children(node: XmlNode | undefined, name: string): readonly XmlNode[] {
  if (!node) return [];
  return node.children.filter((c) => c.name === name);
}

/** Busca o primeiro elemento com o nome informado em profundidade (incluindo o proprio no). */
export function findFirst(node: XmlNode | undefined, name: string): XmlNode | undefined {
  if (!node) return undefined;
  if (node.name === name) return node;
  for (const c of node.children) {
    const found = findFirst(c, name);
    if (found) return found;
  }
  return undefined;
}

/** Retorna o texto de um filho direto (undefined se ausente ou vazio). */
export function text(node: XmlNode | undefined, name: string): string | undefined {
  const c = child(node, name);
  if (!c) return undefined;
  return c.text.length > 0 ? c.text : undefined;
}

/** Retorna o texto de um filho direto ou string vazia. */
export function textOrEmpty(node: XmlNode | undefined, name: string): string {
  return text(node, name) ?? '';
}

/** Retorna o valor numerico (float) de um filho direto. */
export function num(node: XmlNode | undefined, name: string): number | undefined {
  const raw = text(node, name);
  if (raw === undefined) return undefined;
  const parsed = Number(raw);
  return Number.isNaN(parsed) ? undefined : parsed;
}

/** Retorna o valor inteiro de um filho direto. */
export function int(node: XmlNode | undefined, name: string): number | undefined {
  const raw = text(node, name);
  if (raw === undefined) return undefined;
  const parsed = Number.parseInt(raw, 10);
  return Number.isNaN(parsed) ? undefined : parsed;
}

/** Retorna atributo de um no (undefined se ausente). */
export function attr(node: XmlNode | undefined, name: string): string | undefined {
  if (!node) return undefined;
  const val = node.attributes[name];
  return val !== undefined && val.length > 0 ? val : undefined;
}

/** Converte data ISO da SEFAZ (`dhEmi`, `dEmi`, `dPrevEntrega`, `dhEvento`) em Date. */
export function parseXmlDate(raw: string | undefined): Date | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const normalized = /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? `${trimmed}T00:00:00` : trimmed;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? undefined : d;
}
