// =========================================================
// Study Tools: Editor ao Vivo, Correção Automática, Quizzes,
// Mini Projetos, Glossário, Cheat Sheets, Notas, Favoritos,
// Assistente de Erros e Certificado de Conclusão
// =========================================================

export const editorChallenges = [
  {
    id: "free-html",
    mode: "htmlcss",
    title: "Modo Livre (HTML & CSS)",
    description: "Escreva HTML e CSS livremente e veja o resultado ao vivo no painel ao lado.",
    html: '<h1>Olá, Start.dev!</h1>\n<p>Edite este código e veja mudar na hora.</p>\n<button class="btn">Começar</button>',
    css: 'body {\n  font-family: sans-serif;\n  padding: 24px;\n  background: #f5f3ff;\n  color: #292536;\n}\nh1 { color: #514078; }\n.btn {\n  padding: 10px 18px;\n  border: 0;\n  border-radius: 10px;\n  background: #6366f1;\n  color: #fff;\n  font-weight: bold;\n}',
    validate: null,
  },
  {
    id: "ch-html-1",
    mode: "htmlcss",
    title: "Desafio HTML: Cartão de Apresentação",
    description: "Crie um título <h1> com seu nome e um parágrafo <p> descrevendo o que você estuda.",
    html: "<!-- Escreva um <h1> e um <p> abaixo -->\n<h1></h1>\n<p></p>",
    css: "body { font-family: sans-serif; padding: 20px; }\nh1 { color: #514078; }",
    validate: (html) => {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const h1 = doc.querySelector("h1");
      const p = doc.querySelector("p");
      if (!h1 || !h1.textContent.trim()) return { ok: false, msg: "Adicione um texto dentro da tag <h1>." };
      if (!p || !p.textContent.trim()) return { ok: false, msg: "Adicione um texto dentro da tag <p>." };
      return { ok: true, msg: "Perfeito! Você criou um <h1> e um <p> válidos." };
    },
  },
  {
    id: "ch-html-2",
    mode: "htmlcss",
    title: "Desafio HTML: Lista e Link",
    description: "Crie uma lista <ul> com pelo menos 2 itens <li> e um link <a> com href.",
    html: "<h2>Meus links</h2>\n<ul>\n  <li>Item 1</li>\n</ul>",
    css: "body { font-family: sans-serif; padding: 20px; }",
    validate: (html) => {
      const doc = new DOMParser().parseFromString(html, "text/html");
      const items = doc.querySelectorAll("ul li");
      const link = doc.querySelector("a[href]");
      if (items.length < 2) return { ok: false, msg: "Adicione pelo menos 2 itens <li> dentro de <ul>." };
      if (!link || !link.getAttribute("href").trim()) return { ok: false, msg: "Adicione um link <a href=\"...\"> com endereço." };
      return { ok: true, msg: "Ótimo! Você estruturou lista e hiperlink corretamente." };
    },
  },
  {
    id: "ch-css-1",
    mode: "htmlcss",
    title: "Desafio CSS: Botão Arredondado",
    description: "Estilize a classe .btn com background colorido e border-radius para arredondar os cantos.",
    html: '<button class="btn">Enviar</button>',
    css: ".btn {\n  color: white;\n  padding: 12px 20px;\n  border: none;\n  /* Adicione background e border-radius */\n}",
    validate: (html, css) => {
      const clean = css.replace(/\s+/g, " ").toLowerCase();
      if (!/\.btn\s*\{[^}]*background(?:-color)?\s*:/.test(clean)) {
        return { ok: false, msg: "Falta definir background ou background-color dentro de .btn." };
      }
      if (!/\.btn\s*\{[^}]*border-radius\s*:/.test(clean)) {
        return { ok: false, msg: "Falta adicionar border-radius dentro de .btn." };
      }
      return { ok: true, msg: "Mandou bem! Seu botão tem cor de fundo e bordas arredondadas." };
    },
  },
  {
    id: "ch-css-2",
    mode: "htmlcss",
    title: "Desafio CSS: Centralizar com Flexbox",
    description: "Use display: flex e justify-content: center na classe .caixa para centralizar os cartões.",
    html: '<div class="caixa">\n  <div class="item">A</div>\n  <div class="item">B</div>\n</div>',
    css: ".caixa {\n  gap: 12px;\n  /* Adicione display: flex e justify-content: center */\n}\n.item {\n  padding: 14px 20px;\n  background: #6366f1;\n  color: #fff;\n  border-radius: 10px;\n}",
    validate: (_html, css) => {
      const clean = css.replace(/\s+/g, " ").toLowerCase();
      if (!/\.caixa\s*\{[^}]*display\s*:\s*flex/.test(clean)) {
        return { ok: false, msg: "Defina display: flex dentro de .caixa." };
      }
      if (!/\.caixa\s*\{[^}]*justify-content\s*:\s*center/.test(clean)) {
        return { ok: false, msg: "Defina justify-content: center dentro de .caixa." };
      }
      return { ok: true, msg: "Layout Flexbox centralizado com sucesso!" };
    },
  },
  {
    id: "free-js",
    mode: "javascript",
    title: "Modo Livre (JavaScript)",
    description: "Teste variáveis, funções, arrays e veja a saída no console.",
    code: 'const nome = "Dev";\nconst pontos = 10 + 5;\nconsole.log("Olá, " + nome + "! Pontos:", pontos);',
    validate: null,
  },
  {
    id: "ch-js-1",
    mode: "javascript",
    title: "Desafio JS: Soma no Console",
    description: "Declare duas variáveis ou some 8 + 7 e mostre o resultado 15 usando console.log().",
    code: "// Some 8 + 7 e imprima 15 no console\nconst resultado = 0;\nconsole.log(resultado);",
    validate: (_code, outputLines) => {
      if (outputLines.some((line) => line.trim() === "15")) {
        return { ok: true, msg: "Correto! A saída exibiu 15 exatamente como esperado." };
      }
      return { ok: false, msg: `Esperado "15" no console, mas apareceu: ${outputLines.join(" | ") || "(vazio)"}` };
    },
  },
  {
    id: "ch-js-2",
    mode: "javascript",
    title: "Desafio JS: Filtrar Pares de um Array",
    description: "Dado [1, 2, 3, 4, 5, 6], imprima no console apenas os números pares: 2, 4, 6.",
    code: "const numeros = [1, 2, 3, 4, 5, 6];\n// Filtre os pares e mostre com console.log\n",
    validate: (_code, outputLines) => {
      const joined = outputLines.join(" ");
      if (/\b2\b.*\b4\b.*\b6\b/.test(joined) && !/\b[135]\b/.test(joined)) {
        return { ok: true, msg: "Boa! Apenas os números pares foram exibidos." };
      }
      return { ok: false, msg: `Esperado apenas 2, 4 e 6. Saída obtida: ${joined || "(vazio)"}` };
    },
  },
  {
    id: "free-py",
    mode: "python",
    title: "Modo Livre (Python)",
    description: "Escreva print(), variáveis, if, while, laços for e funções direto no navegador.",
    code: 'nome = "Start.dev"\nfor i in range(1, 4):\n    print(f"Passo {i} em {nome}")',
    validate: null,
  },
  {
    id: "ch-py-1",
    mode: "python",
    title: "Desafio Python: Calculadora de Dobro",
    description: "Crie uma variável numero = 7 e use print() para mostrar o dobro dele (14).",
    code: "numero = 7\n# Mostre o dobro de numero com print()\nprint(0)",
    validate: (_code, outputLines) => {
      if (outputLines.some((line) => line.trim() === "14")) {
        return { ok: true, msg: "Acertou! O Python calculou e imprimiu 14." };
      }
      return { ok: false, msg: `Saída esperada: "14". Saída obtida: ${outputLines.join(" | ") || "(vazio)"}` };
    },
  },
  {
    id: "ch-py-2",
    mode: "python",
    title: "Desafio Python: Contagem com for",
    description: "Use um laço for com range(1, 4) para imprimir os números 1, 2 e 3 (um por linha).",
    code: "for i in range(1, 4):\n    # Imprima i aqui\n    pass",
    validate: (_code, outputLines) => {
      const normalized = outputLines.map((l) => l.trim()).join(",");
      if (normalized === "1,2,3") {
        return { ok: true, msg: "Perfeito! O laço imprimiu 1, 2 e 3 na ordem certa." };
      }
      return { ok: false, msg: `Esperado 1, 2, 3 em linhas separadas. Obtido: ${outputLines.join(", ") || "(vazio)"}` };
    },
  },
  {
    id: "ch-py-3",
    mode: "python",
    title: "Desafio Python: Função de Saudação",
    description: "Crie uma função saudar(nome) que imprima 'Olá, Ada!' ao ser chamada com saudar('Ada').",
    code: "def saudar(nome):\n    # Imprima Olá, seguido do nome\n    pass\n\nsaudar('Ada')",
    validate: (_code, outputLines) => {
      if (outputLines.some((l) => l.trim() === "Olá, Ada!")) {
        return { ok: true, msg: "Excelente! Sua função recebeu o argumento e imprimiu a saudação." };
      }
      return { ok: false, msg: `Esperado "Olá, Ada!". Obtido: ${outputLines.join(" | ") || "(vazio)"}` };
    },
  },
];

// ---------- Mini-interpretador Python seguro no navegador ----------
function splitTopLevel(text, sep = ",") {
  const parts = [];
  let current = "";
  let depth = 0;
  let quote = null;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      current += ch;
      if (ch === quote && text[i - 1] !== "\\") quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
    } else if ("([{".includes(ch)) {
      depth++;
      current += ch;
    } else if (")]}".includes(ch)) {
      depth--;
      current += ch;
    } else if (ch === sep && depth === 0) {
      parts.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim() || parts.length) parts.push(current.trim());
  return parts;
}

function pyToString(val) {
  if (val === true) return "True";
  if (val === false) return "False";
  if (val === null || val === undefined) return "None";
  if (Array.isArray(val)) return `[${val.map((v) => (typeof v === "string" ? `'${v}'` : pyToString(v))).join(", ")}]`;
  return String(val);
}

function replaceFloorDivOutsideStrings(expr) {
  let out = "";
  let quote = null;
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (quote) {
      out += ch;
      if (ch === quote && expr[i - 1] !== "\\") quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
    } else if (ch === "/" && expr[i + 1] === "/") {
      out += "/";
      i++;
      // Keep simple floor helper only when clearly dividing numeric tokens
      const leftMatch = out.slice(0, -1).match(/([A-Za-z0-9_.)]+)\s*$/);
      const rightMatch = expr.slice(i + 1).match(/^\s*([A-Za-z0-9_.(]+)/);
      if (leftMatch && rightMatch) {
        out = out.slice(0, out.length - 1 - leftMatch[0].length) + `Math.floor((${leftMatch[1]})/(${rightMatch[1]}))`;
        i += rightMatch[0].length;
      }
    } else {
      out += ch;
    }
  }
  return out;
}

function evalPythonExpr(rawExpr, env, funcs, output = []) {
  let expr = rawExpr.trim();
  if (!expr) return undefined;

  // f-strings f"..." or f'...'
  expr = expr.replace(/f(["'])((?:\\.|(?!\1).)*)\1/g, (_m, _q, inner) => {
    const interpolated = inner.replace(/\{([^}]+)\}/g, (_m2, code) => {
      const val = evalPythonExpr(code, env, funcs, output);
      return pyToString(val);
    });
    return JSON.stringify(interpolated);
  });

  // Translate basic Python literals & operators safely
  const transformed = replaceFloorDivOutsideStrings(expr)
    .replace(/\bTrue\b/g, "true")
    .replace(/\bFalse\b/g, "false")
    .replace(/\bNone\b/g, "null")
    .replace(/\band\b/g, "&&")
    .replace(/\bor\b/g, "||")
    .replace(/\bnot\s+/g, "!")
    .replace(/\.upper\(\)/g, ".toUpperCase()")
    .replace(/\.lower\(\)/g, ".toLowerCase()")
    .replace(/\.strip\(\)/g, ".trim()");

  const helpers = {
    len: (x) => (x && typeof x.length === "number" ? x.length : 0),
    int: (x) => parseInt(x, 10),
    float: (x) => parseFloat(x),
    str: (x) => pyToString(x),
    bool: (x) => Boolean(x),
    round: (x, n = 0) => Number(Number(x).toFixed(n)),
    abs: Math.abs,
    max: (...args) => (args.length === 1 && Array.isArray(args[0]) ? Math.max(...args[0]) : Math.max(...args)),
    min: (...args) => (args.length === 1 && Array.isArray(args[0]) ? Math.min(...args[0]) : Math.min(...args)),
    sum: (arr) => (Array.isArray(arr) ? arr.reduce((a, b) => a + b, 0) : 0),
    range: (...args) => {
      let start = 0, stop = 0, step = 1;
      if (args.length === 1) stop = args[0];
      else if (args.length === 2) [start, stop] = args;
      else if (args.length >= 3) [start, stop, step] = args;
      const out = [];
      if (step === 0) return out;
      for (let i = start; step > 0 ? i < stop : i > stop; i += step) out.push(i);
      return out;
    },
  };

  const scope = { ...helpers, ...env };
  Object.entries(funcs).forEach(([fnName, fnObj]) => {
    scope[fnName] = (...args) => {
      const localEnv = { ...env };
      fnObj.params.forEach((p, idx) => { localEnv[p] = args[idx]; });
      const res = executePyBlock(fnObj.body, localEnv, funcs, output);
      return res.hasReturn ? res.returnValue : null;
    };
  });

  const keys = Object.keys(scope);
  const values = Object.values(scope);
  try {
    const fn = new Function(...keys, `"use strict"; return (${transformed});`);
    return fn(...values);
  } catch (err) {
    if (err instanceof ReferenceError) {
      throw new Error(`NameError: ${err.message.replace("is not defined", "não está definida")}`);
    }
    throw new Error(`SyntaxError: Não foi possível avaliar "${rawExpr}"`);
  }
}

function parsePyLines(code) {
  const rawLines = code.replace(/\r\n/g, "\n").split("\n");
  const parsed = [];
  rawLines.forEach((raw, idx) => {
    const noComment = raw.replace(/(["'])(?:\\.|(?!\1).)*\1|#.*$/g, (m) => (m.startsWith("#") ? "" : m));
    if (!noComment.trim()) return;
    const indent = raw.match(/^\s*/)[0].length;
    parsed.push({ lineNum: idx + 1, indent, text: noComment.trim() });
  });
  return parsed;
}

function collectBlock(lines, startIdx, parentIndent) {
  const block = [];
  let i = startIdx;
  if (i >= lines.length || lines[i].indent <= parentIndent) {
    throw new Error(`IndentationError: Esperado um bloco indentado na linha ${lines[startIdx - 1]?.lineNum || startIdx}.`);
  }
  const blockIndent = lines[i].indent;
  while (i < lines.length && lines[i].indent >= blockIndent) {
    block.push(lines[i]);
    i++;
  }
  return { block, nextIdx: i };
}

function executePyBlock(lines, env, funcs, output = []) {
  let i = 0;
  while (i < lines.length) {
    const { lineNum, indent, text } = lines[i];

    if (text === "pass") {
      i++;
      continue;
    }

    if (text.startsWith("return ") || text === "return") {
      const val = text === "return" ? null : evalPythonExpr(text.slice(7), env, funcs, output);
      return { hasReturn: true, returnValue: val, output };
    }

    if (text.startsWith("print(") && text.endsWith(")")) {
      const inner = text.slice(6, -1).trim();
      if (!inner) {
        output.push("");
      } else {
        const args = splitTopLevel(inner, ",").map((a) => pyToString(evalPythonExpr(a, env, funcs, output)));
        output.push(args.join(" "));
      }
      i++;
      continue;
    }

    if (text.startsWith("def ")) {
      const match = text.match(/^def\s+([A-Za-z_]\w*)\(([^)]*)\):$/);
      if (!match) throw new Error(`SyntaxError (linha ${lineNum}): Definição de função inválida. Use def nome(params):`);
      const params = match[2].trim() ? match[2].split(",").map((p) => p.trim()) : [];
      const { block, nextIdx } = collectBlock(lines, i + 1, indent);
      funcs[match[1]] = { params, body: block };
      i = nextIdx;
      continue;
    }

    if (text.startsWith("while ")) {
      if (!text.endsWith(":")) throw new Error(`SyntaxError (linha ${lineNum}): Faltou ':' no final do while.`);
      const condExpr = text.slice(6, -1);
      const { block, nextIdx } = collectBlock(lines, i + 1, indent);
      let guard = 0;
      while (evalPythonExpr(condExpr, env, funcs, output)) {
        if (++guard > 5000) throw new Error(`RuntimeError (linha ${lineNum}): Laço while interrompido (limite de 5000 iterações).`);
        const res = executePyBlock(block, env, funcs, output);
        if (res.hasReturn) return res;
      }
      i = nextIdx;
      continue;
    }

    if (text.startsWith("for ")) {
      const match = text.match(/^for\s+([A-Za-z_]\w*)\s+in\s+(.+):$/);
      if (!match) throw new Error(`SyntaxError (linha ${lineNum}): Laço for inválido. Use for item in range(...):`);
      const iterable = evalPythonExpr(match[2], env, funcs, output);
      if (!Array.isArray(iterable)) throw new Error(`TypeError (linha ${lineNum}): O alvo do for precisa ser uma lista ou range().`);
      const { block, nextIdx } = collectBlock(lines, i + 1, indent);
      for (const val of iterable) {
        env[match[1]] = val;
        const res = executePyBlock(block, env, funcs, output);
        if (res.hasReturn) return res;
      }
      i = nextIdx;
      continue;
    }

    if (text.startsWith("if ")) {
      if (!text.endsWith(":")) throw new Error(`SyntaxError (linha ${lineNum}): Faltou ':' no final do if.`);
      const cond = Boolean(evalPythonExpr(text.slice(3, -1), env, funcs, output));
      const { block: ifBlock, nextIdx } = collectBlock(lines, i + 1, indent);
      let cursor = nextIdx;
      let ran = false;

      if (cond) {
        const res = executePyBlock(ifBlock, env, funcs, output);
        if (res.hasReturn) return res;
        ran = true;
      }

      while (cursor < lines.length && lines[cursor].indent === indent && (lines[cursor].text.startsWith("elif ") || lines[cursor].text === "else:")) {
        const branch = lines[cursor];
        const { block: branchBlock, nextIdx: branchNext } = collectBlock(lines, cursor + 1, indent);
        if (!ran) {
          const branchCond = branch.text === "else:" ? true : Boolean(evalPythonExpr(branch.text.slice(5, -1), env, funcs, output));
          if (branchCond) {
            const res = executePyBlock(branchBlock, env, funcs, output);
            if (res.hasReturn) return res;
            ran = true;
          }
        }
        cursor = branchNext;
      }
      i = cursor;
      continue;
    }

    // Compound assignment +=, -=, *=
    const augMatch = text.match(/^([A-Za-z_]\w*)\s*(\+=|-=|\*=)\s*(.+)$/);
    if (augMatch) {
      const [, name, op, rhs] = augMatch;
      if (!(name in env)) throw new Error(`NameError (linha ${lineNum}): Variável '${name}' não definida.`);
      const val = evalPythonExpr(rhs, env, funcs, output);
      if (op === "+=") env[name] += val;
      if (op === "-=") env[name] -= val;
      if (op === "*=") env[name] *= val;
      i++;
      continue;
    }

    // Assignment x = expr
    const assignMatch = text.match(/^([A-Za-z_]\w*)\s*=\s*(.+)$/);
    if (assignMatch && !text.includes("==")) {
      env[assignMatch[1]] = evalPythonExpr(assignMatch[2], env, funcs, output);
      i++;
      continue;
    }

    // Standalone expression (like function call)
    evalPythonExpr(text, env, funcs, output);
    i++;
  }
  return { hasReturn: false, output };
}

export function runPythonSnippet(code) {
  try {
    const lines = parsePyLines(code);
    const res = executePyBlock(lines, {}, {}, []);
    return { ok: true, output: res.output };
  } catch (err) {
    return { ok: false, error: err.message || "Erro ao executar Python.", output: [] };
  }
}

export function runJsSnippet(code) {
  const output = [];
  const fakeConsole = {
    log: (...args) => output.push(args.map((a) => (typeof a === "object" ? JSON.stringify(a) : String(a))).join(" ")),
    error: (...args) => output.push(`Erro: ${args.join(" ")}`),
    warn: (...args) => output.push(`Aviso: ${args.join(" ")}`),
  };
  try {
    const fn = new Function("console", `"use strict";\n${code}`);
    fn(fakeConsole);
    return { ok: true, output };
  } catch (err) {
    return { ok: false, error: `${err.name}: ${err.message}`, output };
  }
}

export function explainCodeError(mode, code, errorMsg) {
  const err = (errorMsg || "").toLowerCase();
  if (err.includes("indentationerror") || err.includes("indentado")) {
    return "Em Python, tudo que fica dentro de um 'if', 'for' ou 'def' precisa estar recuado com 4 espaços à direita.";
  }
  if (err.includes("faltou ':'") || (mode === "python" && /:\s*$/.test(code) === false && /\b(if|for|def|else)\b/.test(code) && err.includes("syntax"))) {
    return "Em Python, estruturas como if, for, else e def sempre terminam a linha com dois pontos (:).";
  }
  if (err.includes("nameerror") || err.includes("not defined") || err.includes("não está definida")) {
    return "Você usou uma variável ou função que ainda não foi criada antes dessa linha (ou digitou o nome com maiúscula/minúscula diferente).";
  }
  if (err.includes("unexpected token") || err.includes("syntaxerror")) {
    return "Há um erro de sintaxe: verifique se todos os parênteses (), chaves {} e aspas \" \" foram fechados corretamente.";
  }
  if (mode === "htmlcss" && errorMsg) {
    return errorMsg;
  }
  if (!errorMsg) {
    return "Seu código executou sem erros de sintaxe! Se o desafio ainda não passou, compare o texto exato ou a tag solicitada com a saída.";
  }
  return `Dica do Byte: revise a linha apontada (${errorMsg}) e confira aspas, pontuação e nomes das variáveis.`;
}

// ---------- Quizzes Rápidos com Explicação ----------
const quizTemplatesByCourse = {
  html: (lesson) => ({
    question: `Sobre "${lesson.title}", qual prática está correta em HTML?`,
    options: [
      "Usar tags semânticas abertas e fechadas na ordem certa",
      "Colocar tudo dentro de uma única tag <p> sem atributos",
      "Escrever estilos CSS diretamente no lugar do <!DOCTYPE>",
    ],
    answer: 0,
    explanation: `Em HTML (${lesson.title}), cada elemento tem uma função clara (${lesson.tokens[0]}). Abrir e fechar tags na ordem certa garante acessibilidade e leitura pelo navegador.`,
  }),
  css: (lesson) => ({
    question: `Ao aplicar "${lesson.title}" no CSS, o que é indispensável?`,
    options: [
      "Usar dois pontos entre propriedade e valor e encerrar com ;",
      "Declarar variáveis com const antes de cada regra CSS",
      "Fechar cada propriedade com </css>",
    ],
    answer: 0,
    explanation: `Regras CSS sempre seguem o formato seletor { propriedade: valor; }. Esquecer ':' ou ';' faz o navegador ignorar a regra.`,
  }),
  python: (lesson) => ({
    question: `Em Python (${lesson.title}), qual característica torna o código válido?`,
    options: [
      "Usar ponto e vírgula obrigatório em todas as linhas",
      "Respeitar a indentação e os dois pontos (:) nos blocos",
      "Declarar int ou string antes de criar qualquer variável",
    ],
    answer: 1,
    explanation: `Python usa indentação (espaços no início da linha) e ':' no fim de estruturas como if, for e def para saber onde cada bloco começa e termina.`,
  }),
  javascript: (lesson) => ({
    question: `Em JavaScript (${lesson.title}), por que usamos const por padrão?`,
    options: [
      "Para evitar reatribuições acidentais e deixar o código mais seguro",
      "Porque const transforma texto em número automaticamente",
      "Porque let não funciona dentro de funções",
    ],
    answer: 0,
    explanation: `const impede que a referência da variável seja trocada por acidente, evitando bugs difíceis em aplicações web.`,
  }),
  sql: () => ({
    question: "Em SQL, por que devemos filtrar com WHERE em comandos de busca ou alteração?",
    options: [
      "Para agir apenas nos registros desejados e não na tabela inteira",
      "Porque o SQL não aceita mais de uma coluna sem WHERE",
      "Para apagar automaticamente as colunas vazias",
    ],
    answer: 0,
    explanation: "Sem WHERE, comandos como UPDATE ou DELETE afetam todas as linhas da tabela de uma só vez.",
  }),
};

export function getQuizForLesson(lesson, course) {
  if (lesson.quiz) return lesson.quiz;
  const builder = quizTemplatesByCourse[course.id];
  if (builder) return builder(lesson);

  const codePreview = lesson.tokens.join(" ");
  return {
    question: `Na fase "${lesson.title}" (${course.name}), qual instrução executa o desafio proposto?`,
    options: [
      codePreview,
      `${course.name.toLowerCase()}.executar_tudo()`,
      `/* ${lesson.title} */`,
    ],
    answer: 0,
    explanation: `${lesson.intro} A sintaxe correta é "${codePreview}" porque segue exatamente a estrutura exigida por ${course.name}.`,
  };
}

// ---------- Mini Projetos Guiados por Trilha ----------
const miniProjects = {
  html: {
    title: "Página de Perfil Pessoal",
    desc: "Construa uma página HTML com seu título, bio, lista de interesses e link para contato.",
    steps: ["Crie um <h1> com seu nome e um <p> de apresentação", "Liste 3 habilidades usando <ul> e <li>", "Adicione um botão ou link <a> para seu portfólio"],
    mode: "htmlcss",
    html: '<h1>Seu Nome</h1>\n<p>Estudante de programação no Start.dev</p>\n<ul>\n  <li>HTML Semântico</li>\n  <li>CSS Moderno</li>\n  <li>Lógica de Programação</li>\n</ul>\n<a href="#contato">Entrar em contato</a>',
    css: "body { font-family: sans-serif; padding: 24px; line-height: 1.6; }\nh1 { color: #514078; }",
  },
  css: {
    title: "Card de Perfil Glassmorphism",
    desc: "Estilize um cartão moderno centralizado com Flexbox, sombra suave e cantos arredondados.",
    steps: ["Centralize o cartão na tela com display: flex", "Aplique border-radius e padding confortável", "Adicione um efeito :hover no botão principal"],
    mode: "htmlcss",
    html: '<div class="card">\n  <h2>Dev Start</h2>\n  <p>Criando interfaces responsivas.</p>\n  <button class="btn">Seguir</button>\n</div>',
    css: "body { display: flex; justify-content: center; padding: 32px; background: #17141e; font-family: sans-serif; }\n.card { background: #262036; color: #fff; padding: 24px; border-radius: 18px; width: 260px; }\n.btn { background: #8966cb; color: #fff; border: 0; padding: 10px 16px; border-radius: 10px; cursor: pointer; }",
  },
  python: {
    title: "Calculadora de Notas em Python",
    desc: "Crie um script Python que calcula a média de 3 notas e exibe se o aluno foi aprovado.",
    steps: ["Defina uma função calcular_media(n1, n2, n3)", "Verifique com if se a média é >= 7", "Exiba o resultado formatado com print()"],
    mode: "python",
    code: 'def calcular_media(n1, n2, n3):\n    return round((n1 + n2 + n3) / 3, 1)\n\nmedia = calcular_media(8, 7.5, 9)\nprint(f"Média final: {media}")\nif media >= 7:\n    print("Status: Aprovado!")\nelse:\n    print("Status: Em revisão")',
  },
  javascript: {
    title: "Contador Interativo com JS",
    desc: "Crie uma mini lógica JavaScript manipulando estado e exibindo resultados no console ou DOM.",
    steps: ["Use const e let para guardar o estado", "Crie uma função de cálculo", "Exiba os resultados usando console.log()"],
    mode: "javascript",
    code: 'const tarefas = ["Estudar HTML", "Praticar JS", "Subir projeto"];\nconsole.log("Total de tarefas:", tarefas.length);\ntarefas.forEach((item, i) => console.log(`${i + 1}. ${item}`));',
  },
  sql: {
    title: "Relatório de Alunos em SQL (Simulado em JS)",
    desc: "Simule uma consulta filtrada e ordenada sobre registros de estudantes para praticar lógica de dados.",
    steps: ["Filtre registros por critério (WHERE)", "Ordene por XP decrescente (ORDER BY)", "Exiba um resumo limpo no console"],
    mode: "javascript",
    code: 'const usuarios = [\n  { nome: "Ada", xp: 450, ativo: true },\n  { nome: "Linus", xp: 320, ativo: true },\n  { nome: "Visitante", xp: 10, ativo: false }\n];\nconst ativos = usuarios.filter(u => u.ativo).sort((a, b) => b.xp - a.xp);\nativos.forEach(u => console.log(`${u.nome}: ${u.xp} XP`));',
  },
  ia: {
    title: "Classificador Simples de Prompts em Python",
    desc: "Construa uma função Python que analisa o objetivo de um prompt e sugere o melhor formato de resposta.",
    steps: ["Crie uma função classificar_prompt(texto)", "Verifique palavras-chave com if/elif", "Teste diferentes entradas com print()"],
    mode: "python",
    code: 'def classificar_prompt(texto):\n    t = texto.lower()\n    if "erro" in t or "bug" in t:\n        return "Modo Depuração"\n    elif "resumo" in t:\n        return "Modo Síntese"\n    return "Modo Explicação"\n\nprint(classificar_prompt("Me ajude com um bug no Python"))\nprint(classificar_prompt("Faça um resumo de SQL"))',
  },
  git: {
    title: "Gerador de Mensagens Semânticas de Commit",
    desc: "Padronize commits seguindo Conventional Commits (feat, fix, docs) em Python.",
    steps: ["Receba tipo e descrição na função", "Formate com f-string", "Valide se o tipo é permitido"],
    mode: "python",
    code: 'def criar_commit(tipo, mensagem):\n    return f"{tipo}: {mensagem}"\n\nprint(criar_commit("feat", "adiciona editor interativo"))\nprint(criar_commit("fix", "corrige validação de cadastro"))',
  },
};

export function getMiniProjectForCourse(course) {
  if (miniProjects[course.id]) return miniProjects[course.id];
  return {
    title: `Mini Projeto: Prática de ${course.name}`,
    desc: `Coloque em prática o que aprendeu na trilha de ${course.name} e publique no seu portfólio da comunidade.`,
    steps: [
      `Revise os conceitos essenciais da trilha ${course.name}`,
      "Teste sua lógica no Editor de Código",
      "Compartilhe o resultado na aba Comunidade",
    ],
    mode: "htmlcss",
    html: `<h1>Meu projeto de ${course.name}</h1>\n<p>Construído após concluir os desafios da trilha.</p>`,
    css: "body { font-family: sans-serif; padding: 24px; color: #292536; }",
  };
}

// ---------- Glossário e Cheat Sheets ----------
export const glossaryTerms = [
  { term: "Variável", tag: "Fundamentos", desc: "Espaço com nome na memória usado para guardar um valor (texto, número, lista) e reutilizar depois." },
  { term: "Função", tag: "Lógica", desc: "Bloco de código reutilizável que recebe entradas (parâmetros), processa algo e pode devolver um resultado com return." },
  { term: "Laço (Loop)", tag: "Lógica", desc: "Estrutura como for ou while que repete automaticamente um conjunto de instruções várias vezes." },
  { term: "Condicional (if / else)", tag: "Lógica", desc: "Decide qual bloco de código será executado dependendo se uma comparação é verdadeira ou falsa." },
  { term: "Array / Lista", tag: "Dados", desc: "Coleção ordenada de vários itens armazenados em sequência dentro de uma única variável." },
  { term: "HTML & Tag", tag: "Front-end", desc: "Linguagem de marcação que estrutura páginas da web usando rótulos como <h1>, <p> e <button>." },
  { term: "CSS & Seletor", tag: "Front-end", desc: "Folha de estilos que controla cores, fontes, espaçamentos e layout (Flexbox e Grid) dos elementos HTML." },
  { term: "DOM", tag: "JavaScript", desc: "Representação em árvore dos elementos da página HTML que o JavaScript usa para ler e mudar a tela ao vivo." },
  { term: "API & JSON", tag: "Back-end", desc: "Interface de comunicação entre sistemas que geralmente troca dados no formato leve JSON (chave e valor)." },
  { term: "SQL", tag: "Banco de Dados", desc: "Linguagem padrão para consultar, inserir, atualizar e relacionar dados em bancos relacionais (SELECT, INSERT, JOIN)." },
  { term: "Hash de Senha", tag: "Segurança", desc: "Transformação irreversível que protege senhas no banco de dados para que ninguém veja a senha original." },
  { term: "Git & Commit", tag: "Ferramentas", desc: "Sistema de versionamento que registra cada marco do histórico do seu código com segurança." },
  { term: "Prompt & Token", tag: "IA", desc: "Prompt é a instrução enviada a um modelo de IA; tokens são os pedaços de texto que a IA processa." },
  { term: "Deploy", tag: "DevOps", desc: "Ato de publicar seu projeto em um servidor online para que qualquer pessoa acesse pelo navegador." },
];

export const cheatSheets = [
  {
    title: "HTML Essencial",
    code: '<h1>Título</h1>\n<p>Parágrafo</p>\n<a href="/rota">Link</a>\n<img src="foto.png" alt="Descrição">\n<form method="POST" action="/enviar">\n  <input type="email" required>\n  <button type="submit">Enviar</button>\n</form>',
  },
  {
    title: "CSS Flexbox & Grid",
    code: ".centro {\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  gap: 12px;\n}\n.grade {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n}",
  },
  {
    title: "Python Rápido",
    code: 'nome = "Ana"\nprint(f"Olá, {nome}")\n\nfor i in range(5):\n    if i % 2 == 0:\n        print(i)\n\ndef somar(a, b):\n    return a + b',
  },
  {
    title: "JavaScript & DOM",
    code: 'const btn = document.getElementById("btn");\nbtn.addEventListener("click", () => {\n  console.log("Clicou!");\n});\nconst res = await fetch("/api");',
  },
  {
    title: "SQL Consultas",
    code: "SELECT nome, email FROM usuarios\nWHERE nivel_programacao IS NOT NULL\nORDER BY id DESC;\n\nINSERT INTO usuarios (nome) VALUES ('Ana');",
  },
  {
    title: "Git & Terminal",
    code: "git status\ngit add .\ngit commit -m \"feat: nova tela\"\ngit push origin main\n\nls -la   # listar arquivos\ncd pasta # entrar na pasta",
  },
];

// ---------- Favoritos e Anotações por Lição ----------
export function getFavoritesKey(userId) {
  return `startdev-favorites-v1:user-${userId || "0"}`;
}
export function getNotesKey(userId) {
  return `startdev-notes-v1:user-${userId || "0"}`;
}

export function loadFavorites(userId) {
  try {
    const arr = JSON.parse(localStorage.getItem(getFavoritesKey(userId)) || "[]");
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function toggleFavoriteLesson(userId, lessonId) {
  const favs = loadFavorites(userId);
  const idx = favs.indexOf(lessonId);
  if (idx >= 0) favs.splice(idx, 1);
  else favs.push(lessonId);
  try {
    localStorage.setItem(getFavoritesKey(userId), JSON.stringify(favs));
  } catch {}
  return favs.includes(lessonId);
}

export function loadLessonNotes(userId) {
  try {
    const obj = JSON.parse(localStorage.getItem(getNotesKey(userId)) || "{}");
    return obj && typeof obj === "object" && !Array.isArray(obj) ? obj : {};
  } catch {
    return {};
  }
}

export function saveLessonNote(userId, lessonId, text) {
  const notes = loadLessonNotes(userId);
  const clean = text.trim();
  if (clean) notes[lessonId] = clean;
  else delete notes[lessonId];
  try {
    localStorage.setItem(getNotesKey(userId), JSON.stringify(notes));
  } catch {}
}

// ---------- Flashcards de Memorização Ativa ----------
export const flashcardsDeck = [
  { id: "fc-1", track: "HTML", q: "Qual a diferença entre <h1> e <h2>?", a: "<h1> é o título principal da página (deve haver 1 por tela para boa semântica/SEO); <h2> marca seções secundárias." },
  { id: "fc-2", track: "HTML", q: "Para que serve o atributo alt em <img>?", a: "Exibe uma descrição textual caso a imagem não carregue e permite que leitores de tela descrevam a imagem." },
  { id: "fc-3", track: "CSS", q: "Qual a diferença entre margin e padding?", a: "padding é o espaço interno entre o conteúdo e a borda; margin é o espaço externo entre a borda e outros elementos." },
  { id: "fc-4", track: "CSS", q: "Como centralizar itens horizontal e verticalmente com Flexbox?", a: "Use display: flex; justify-content: center; align-items: center; no elemento pai." },
  { id: "fc-5", track: "Python", q: "Para que serve range(1, 5) no laço for?", a: "Gera a sequência 1, 2, 3, 4 (o número inicial entra e o limite final 5 fica de fora)." },
  { id: "fc-6", track: "Python", q: "O que significa indentação em Python?", a: "Os espaços no início da linha indicam quais comandos pertencem a um if, for, while ou def." },
  { id: "fc-7", track: "JavaScript", q: "Quando usar const em vez de let?", a: "Use const sempre que a variável não for reatribuída; use let apenas quando o valor precisar mudar depois." },
  { id: "fc-8", track: "JavaScript", q: "O que faz document.querySelector('.btn')?", a: "Retorna o primeiro elemento HTML da página que corresponde ao seletor CSS '.btn'." },
  { id: "fc-9", track: "SQL", q: "Qual comando busca dados sem duplicar valores repetidos?", a: "SELECT DISTINCT coluna FROM tabela; elimina linhas repetidas no resultado." },
  { id: "fc-10", track: "SQL", q: "Por que sempre conferir o WHERE antes de rodar DELETE?", a: "Sem WHERE, o comando DELETE remove todos os registros da tabela inteira de uma vez." },
  { id: "fc-11", track: "Git", q: "Qual a diferença entre git add e git commit?", a: "git add prepara (stage) as alterações escolhidas; git commit registra permanentemente esse pacote no histórico." },
  { id: "fc-12", track: "IA", q: "O que torna um prompt para IA mais preciso?", a: "Dar contexto claro, formato esperado da resposta, restrições e exemplos concretos do que você precisa." },
];

export function getMasteredFlashcardsKey(userId) {
  return `startdev-flashcards-v1:user-${userId || "0"}`;
}

export function loadMasteredFlashcards(userId) {
  try {
    const arr = JSON.parse(localStorage.getItem(getMasteredFlashcardsKey(userId)) || "[]");
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function markFlashcardMastered(userId, cardId) {
  const arr = loadMasteredFlashcards(userId);
  if (arr.includes(cardId)) return false;
  arr.push(cardId);
  try {
    localStorage.setItem(getMasteredFlashcardsKey(userId), JSON.stringify(arr));
  } catch {}
  return true;
}

// ---------- Gerador de Certificado PNG / Impressão PDF ----------
export function renderCertificateToCanvas(canvas, { userName, courseName, dateText, totalXp }) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;

  // Fundo escuro futurista
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#141022");
  bg.addColorStop(1, "#261c42");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Brilho roxo decorativo
  const glow = ctx.createRadialGradient(w * 0.85, h * 0.2, 10, w * 0.85, h * 0.2, 340);
  glow.addColorStop(0, "rgba(137, 102, 203, 0.35)");
  glow.addColorStop(1, "rgba(137, 102, 203, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Borda dupla
  ctx.strokeStyle = "#8966cb";
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, w - 48, h - 48);
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(36, 36, w - 72, h - 72);

  // Cabeçalho
  ctx.fillStyle = "#c5a9ff";
  ctx.font = "bold 20px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("START.DEV · CERTIFICADO DE CONCLUSÃO", w / 2, 105);

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "22px sans-serif";
  ctx.fillText("Certificamos com orgulho que", w / 2, 175);

  // Nome do aluno
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 46px sans-serif";
  ctx.fillText(userName || "Estudante", w / 2, 240);

  // Linha divisória
  ctx.strokeStyle = "#6366f1";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 200, 265);
  ctx.lineTo(w / 2 + 200, 265);
  ctx.stroke();

  ctx.fillStyle = "#cbd5e1";
  ctx.font = "21px sans-serif";
  ctx.fillText("concluiu com êxito todas as fases da trilha", w / 2, 320);

  ctx.fillStyle = "#a5b4fc";
  ctx.font = "bold 36px sans-serif";
  ctx.fillText(courseName, w / 2, 375);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "18px sans-serif";
  ctx.fillText(`Emitido em ${dateText} · ${totalXp} XP acumulados`, w / 2, 450);

  ctx.fillStyle = "#e2e8f0";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText("Plataforma Interativa Start.dev", w / 2, 515);
}
