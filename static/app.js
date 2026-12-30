import {
  getCurrentStreak,
  getDifficulty,
  getDueReviews,
  normalizeProgress,
  scheduleReviewAfterSuccess,
} from "./learning-state.js";
import {
  cheatSheets,
  editorChallenges,
  explainCodeError,
  flashcardsDeck,
  getMiniProjectForCourse,
  getQuizForLesson,
  glossaryTerms,
  loadFavorites,
  loadLessonNotes,
  loadMasteredFlashcards,
  markFlashcardMastered,
  renderCertificateToCanvas,
  runJsSnippet,
  runPythonSnippet,
  saveLessonNote,
  toggleFavoriteLesson,
} from "./study-tools.js";

const courses = [
  { id: "html", name: "HTML", short: "5", description: "Monte a estrutura de páginas", color: "html", count: 20 },
  { id: "css", name: "CSS", short: "#", description: "Estilize páginas com cores", color: "css", count: 20 },
  { id: "python", name: "Python", short: "PY", description: "Aprenda lógica passo a passo", color: "python", count: 20 },
  { id: "javascript", name: "JavaScript", short: "JS", description: "Dê vida às páginas", color: "javascript", count: 20 },
  { id: "java", name: "Java", short: "J", description: "Crie programas passo a passo", color: "java", count: 20 },
  { id: "csharp", name: "C#", short: "C#", description: "Seu primeiro programa em C#", color: "csharp", count: 20 },
  { id: "cpp", name: "C++", short: "C++", description: "Lógica e programas rápidos", color: "cpp", count: 20 },
  { id: "node", name: "Node.js", short: "N", description: "Crie aplicações JavaScript no servidor", color: "node", count: 20 },
  { id: "typescript", name: "TypeScript", short: "TS", description: "Escreva JavaScript com tipos", color: "typescript", count: 20 },
  { id: "php", name: "PHP", short: "PHP", description: "Crie páginas e aplicações dinâmicas", color: "php", count: 20 },
  { id: "bash", name: "Bash / Shell", short: "$", description: "Automatize tarefas no terminal", color: "bash", count: 20 },
  { id: "sql", name: "SQL", short: "SQL", description: "Consulte e transforme dados", color: "sql", count: 20 },
  { id: "frontend", name: "Front-end", short: "FE", description: "Construa interfaces para a web", color: "frontend", count: 20 },
  { id: "backend", name: "Back-end", short: "BE", description: "Desenvolva APIs e serviços", color: "backend", count: 20 },
  { id: "database", name: "Banco de dados", short: "DB", description: "Modele e armazene informações", color: "database", count: 20 },
  { id: "ai", name: "Inteligência Artificial", short: "IA", description: "Explore conceitos e práticas de IA", color: "ai", count: 20 },
  { id: "git", name: "Git e GitHub", short: "GIT", description: "Versione código e colabore em projetos", color: "git", count: 20 },
  { id: "games", name: "Desenvolvimento de jogos", short: "🎮", description: "Crie mecânicas para jogos", color: "games", count: 20 },
];

const catalogCourses = [
  { title: "HTML", category: "DESENVOLVIMENTO WEB", cover: "HTML", theme: "html", description: "Monte a estrutura das suas primeiras páginas.", courseId: "html" },
  { title: "CSS", category: "DESENVOLVIMENTO WEB", cover: "CSS", theme: "css", description: "Estilize páginas com cores, formas e layouts.", courseId: "css" },
  { title: "JavaScript", category: "PROGRAMAÇÃO", cover: "JavaScript", theme: "javascript", description: "Adicione interatividade e lógica às suas páginas.", courseId: "javascript" },
  { title: "Python", category: "PROGRAMAÇÃO", cover: "Python", theme: "python", description: "Aprenda lógica e construa programas passo a passo.", courseId: "python" },
  { title: "Node.js", category: "BACK-END", cover: "Node.js", theme: "node", description: "Use JavaScript para criar aplicações no servidor.", courseId: "node" },
  { title: "TypeScript", category: "PROGRAMAÇÃO", cover: "TypeScript", theme: "typescript", description: "Escreva JavaScript com tipos e mais segurança.", courseId: "typescript" },
  { title: "PHP", category: "BACK-END", cover: "PHP", theme: "php", description: "Aprenda a criar aplicações e sites dinâmicos.", courseId: "php" },
  { title: "Bash / Shell", category: "AUTOMAÇÃO", cover: "Bash / Shell", theme: "bash", description: "Automatize tarefas e navegue pelo terminal.", courseId: "bash" },
  { title: "SQL", category: "BANCO DE DADOS", cover: "SQL", theme: "sql", description: "Consulte, organize e transforme dados.", courseId: "sql" },
  { title: "Front-end", category: "DESENVOLVIMENTO WEB", cover: "Front-end", theme: "frontend", description: "Construa interfaces acessíveis e responsivas.", courseId: "frontend" },
  { title: "Back-end", category: "DESENVOLVIMENTO WEB", cover: "Back-end", theme: "backend", description: "Entenda APIs, regras de negócio e servidores.", courseId: "backend" },
  { title: "Banco de dados", category: "DADOS", cover: "Banco de dados", theme: "database", description: "Modele e armazene informações de aplicações.", courseId: "database" },
  { title: "Inteligência Artificial", category: "INTELIGÊNCIA ARTIFICIAL", cover: "IA", theme: "ai", description: "Conheça os conceitos e as ferramentas de IA.", courseId: "ai" },
  { title: "Java", category: "PROGRAMAÇÃO", cover: "Java", theme: "java", description: "Pratique programação com uma linguagem versátil.", courseId: "java" },
  { title: "Git e GitHub", category: "FERRAMENTAS", cover: "Git + GitHub", theme: "git", description: "Versione projetos e colabore com outras pessoas.", courseId: "git" },
  { title: "Desenvolvimento de jogos", category: "DESENVOLVIMENTO", cover: "Games", theme: "games", description: "Descubra lógica, mecânicas e criação de jogos.", courseId: "games" },
  { title: "C#", category: "PROGRAMAÇÃO", cover: "C#", theme: "csharp", description: "Pratique uma linguagem versátil para apps e jogos.", courseId: "csharp" },
  { title: "C++", category: "PROGRAMAÇÃO", cover: "C++", theme: "cpp", description: "Explore lógica e programação de alto desempenho.", courseId: "cpp" },
];

const unitMeta = {
  1: { title: "Fundamentos essenciais" },
  2: { title: "Prática e construção" },
  3: { title: "Desafios avançados" },
};

const mascotLevels = [
  { minXp: 0, title: "Novato" },
  { minXp: 120, title: "Aprendiz" },
  { minXp: 400, title: "Dev em evolução" },
  { minXp: 900, title: "Especialista" },
  { minXp: 1800, title: "Mestre do código" },
];

const lessons = [
  // ================= HTML (15 FASES) =================
  {
    id: "html-1", course: "html", unit: 1, number: 1, title: "Sua primeira página", duration: 3, xp: 20,
    intro: "HTML é o esqueleto da página. Use <h1> para mostrar o título principal.",
    heading: "Escreva em HTML:",
    prompt: 'Título principal: "Oi!"',
    tokens: ["<h1>", "Oi!", "</h1>"],
    distractors: ["<p>", "</h2>"],
    hint: "Comece com <h1>, coloque o texto Oi! e feche com </h1>.",
  },
  {
    id: "html-2", course: "html", unit: 1, number: 2, title: "Textos e parágrafos", duration: 3, xp: 20,
    intro: "A tag <p> organiza textos corridos em parágrafos bem estruturados.",
    heading: "Escreva em HTML:",
    prompt: 'Parágrafo: "Olá!"',
    tokens: ["<p>", "Olá!", "</p>"],
    distractors: ["<h1>", "</text>"],
    hint: "Envolva Olá! com <p> e </p>.",
  },
  {
    id: "html-3", course: "html", unit: 1, number: 3, title: "Links de navegação", duration: 4, xp: 30,
    intro: "A tag <a> com o atributo href cria links clicáveis para qualquer endereço.",
    heading: "Monte o link em HTML:",
    prompt: 'Link para "/app" escrito "Entrar"',
    tokens: ["<a", 'href="/app">', "Entrar", "</a>"],
    distractors: ['src="/app">', "</link>"],
    hint: 'Links usam <a href="/app">Entrar</a>.',
  },
  {
    id: "html-4", course: "html", unit: 2, number: 4, title: "Listas ordenadas e simples", duration: 4, xp: 35,
    intro: "Itens de uma lista ficam dentro de <li>, envolvidos por <ul>.",
    heading: "Escreva o item da lista:",
    prompt: 'Item de lista: "HTML"',
    tokens: ["<ul>", "<li>HTML</li>", "</ul>"],
    distractors: ["<ol>", "<item>HTML</item>"],
    hint: "Coloque <li>HTML</li> dentro de <ul> ... </ul>.",
  },
  {
    id: "html-5", course: "html", unit: 2, number: 5, title: "Imagens na prática", duration: 5, xp: 45,
    intro: "Imagens usam <img> com o atributo src apontando para o arquivo.",
    heading: "Monte a imagem em HTML:",
    prompt: 'Mostrar a imagem "logo.png"',
    tokens: ["<img", 'src="logo.png"', ">"],
    distractors: ['href="logo.png"', "</img>"],
    hint: 'A tag <img> usa src="logo.png" e não precisa de tag de fechamento.',
  },
  {
    id: "html-6", course: "html", unit: 2, number: 6, title: "Botões e ações", duration: 5, xp: 50,
    intro: "Botões de envio de formulário usam type=\"submit\".",
    heading: "Monte o botão em HTML:",
    prompt: 'Botão de envio escrito "Enviar"',
    tokens: ["<button", 'type="submit">', "Enviar", "</button>"],
    distractors: ['type="send">', "</btn>"],
    hint: 'Use <button type="submit">Enviar</button>.',
  },
  {
    id: "html-7", course: "html", unit: 2, number: 7, title: "HTML semântico moderno", duration: 5, xp: 60,
    intro: "Sites modernos usam <main> para identificar o conteúdo principal da página.",
    heading: "Estruture em HTML semântico:",
    prompt: 'Seção dentro do conteúdo principal',
    tokens: ["<main>", "<section>", "Conteúdo", "</section>", "</main>"],
    distractors: ["<center>", "</div>"],
    hint: "Abra <main>, dentro coloque <section>Conteúdo</section> e feche </main>.",
  },
  {
    id: "html-8", course: "html", unit: 3, number: 8, title: "Campos de formulário", duration: 6, xp: 75,
    intro: "Para ocultar os caracteres da senha, use <input> com type=\"password\".",
    heading: "Monte o campo em HTML:",
    prompt: 'Campo de senha obrigatório',
    tokens: ["<input", 'type="password"', "required", ">"],
    distractors: ['type="text"', "needed"],
    hint: 'Combine <input, type="password", required e >.',
  },
  {
    id: "html-9", course: "html", unit: 3, number: 9, title: "Atributos obrigatórios e labels", duration: 6, xp: 85,
    intro: "O atributo for do <label> conecta o rótulo ao input correspondente.",
    heading: "Monte o rótulo acessível:",
    prompt: 'Rótulo "E-mail" ligado ao campo "email"',
    tokens: ["<label", 'for="email">', "E-mail", "</label>"],
    distractors: ['id="email">', "<span>"],
    hint: 'Use <label for="email">E-mail</label>.',
  },
  {
    id: "html-10", course: "html", unit: 3, number: 10, title: "Chefão: Formulário de envio POST", duration: 8, xp: 120,
    intro: "Chefão de HTML! Formulários de login enviam dados usando method=\"POST\".",
    heading: "Monte o formulário completo:",
    prompt: 'Formulário POST para "/login"',
    tokens: ["<form", 'method="POST"', 'action="/login">', "</form>"],
    distractors: ['method="GET"', 'href="/login">', "<input>"],
    hint: 'Comece com <form method="POST" action="/login"> e feche com </form>.',
  },

  // ================= CSS (15 FASES) =================
  {
    id: "css-1", course: "css", unit: 1, number: 1, title: "Cores com CSS", duration: 3, xp: 20,
    intro: "A propriedade color muda a cor do texto de um seletor.",
    heading: "Escreva em CSS:",
    prompt: "Texto verde em parágrafos <p>",
    tokens: ["p {", "color:", "green;", "}"],
    distractors: ["background:", "font:"],
    hint: "Dentro de p { }, use color: green;",
  },
  {
    id: "css-2", course: "css", unit: 1, number: 2, title: "Tamanhos e fontes", duration: 3, xp: 20,
    intro: "font-size controla o tamanho das letras em pixels (px).",
    heading: "Escreva em CSS:",
    prompt: "Título h1 com tamanho 32px",
    tokens: ["h1 {", "font-size:", "32px;", "}"],
    distractors: ["text-size:", "color:"],
    hint: "Use font-size: 32px; dentro de h1 { }.",
  },
  {
    id: "css-3", course: "css", unit: 1, number: 3, title: "Classes e seletores", duration: 4, xp: 30,
    intro: "Seletores de classe no CSS sempre começam com ponto (.).",
    heading: "Estilize a classe .btn:",
    prompt: "Classe .btn com fundo branco",
    tokens: [".btn {", "background:", "white;", "}"],
    distractors: ["#btn {", "color:"],
    hint: "Classes começam com .btn { e usam background: white;.",
  },
  {
    id: "css-4", course: "css", unit: 2, number: 4, title: "Box Model: Margin vs Padding", duration: 4, xp: 35,
    intro: "margin cria espaço externo; padding cria espaço interno.",
    heading: "Monte o espaçamento externo:",
    prompt: "Afastar .card em 16px por fora",
    tokens: [".card {", "margin:", "16px;", "}"],
    distractors: ["padding:", "gap:"],
    hint: "Espaço externo ao redor do card usa margin: 16px;.",
  },
  {
    id: "css-5", course: "css", unit: 2, number: 5, title: "Cantos arredondados", duration: 5, xp: 45,
    intro: "border-radius arredonda os cantos de cartões e botões.",
    heading: "Arredonde o cartão:",
    prompt: "Cantos de 16px na classe .card",
    tokens: [".card {", "border-radius:", "16px;", "}"],
    distractors: ["border-style:", "corner-radius:"],
    hint: "Use border-radius: 16px;.",
  },
  {
    id: "css-6", course: "css", unit: 2, number: 6, title: "Alinhamento com Flexbox", duration: 5, xp: 50,
    intro: "Ative Flexbox com display: flex e centralize com justify-content: center.",
    heading: "Centralize com Flexbox:",
    prompt: "Container flex centralizado na horizontal",
    tokens: [".box {", "display:", "flex;", "justify-content:", "center;", "}"],
    distractors: ["grid;", "align-left:"],
    hint: "Use display: flex; e justify-content: center;.",
  },
  {
    id: "css-7", course: "css", unit: 2, number: 7, title: "Estados interativos (:hover)", duration: 5, xp: 60,
    intro: ":hover aplica um estilo quando o cursor passa em cima do elemento.",
    heading: "Crie um efeito hover:",
    prompt: "Mudar cor do botão para branco ao passar o mouse",
    tokens: [".btn:hover {", "color:", "#fff;", "}"],
    distractors: [".btn:click {", "opacity:"],
    hint: "Use a pseudo-classe .btn:hover { color: #fff; }.",
  },
  {
    id: "css-8", course: "css", unit: 3, number: 8, title: "Layouts com CSS Grid", duration: 6, xp: 75,
    intro: "CSS Grid organiza itens em colunas iguais com grid-template-columns.",
    heading: "Monte uma grade de 3 colunas:",
    prompt: "Grid com 3 colunas iguais",
    tokens: [".grid {", "display:", "grid;", "grid-template-columns:", "repeat(3, 1fr);", "}"],
    distractors: ["flex;", "columns-count:"],
    hint: "Use display: grid; seguido de grid-template-columns: repeat(3, 1fr);.",
  },
  {
    id: "css-9", course: "css", unit: 3, number: 9, title: "Responsividade (@media)", duration: 6, xp: 85,
    intro: "@media (max-width: 480px) adapta o layout para telas de celular.",
    heading: "Crie a regra para celular:",
    prompt: "Regra CSS para telas até 480px",
    tokens: ["@media", "(max-width:", "480px)", "{", "}"],
    distractors: ["@screen", "(min-height:", "px;"],
    hint: "Escreva @media (max-width: 480px) { }.",
  },
  {
    id: "css-10", course: "css", unit: 3, number: 10, title: "Chefão: Vidro fosco (Glassmorphism)", duration: 8, xp: 120,
    intro: "Chefão de CSS! Combine backdrop-filter: blur(12px) com cantos arredondados.",
    heading: "Monte o card Glassmorphism:",
    prompt: "Card com desfoque de 12px e borda de 16px",
    tokens: [".glass {", "backdrop-filter:", "blur(12px);", "border-radius:", "16px;", "}"],
    distractors: ["filter:", "shadow(12px);", "margin:"],
    hint: "Use backdrop-filter: blur(12px); e border-radius: 16px;.",
  },

  // ================= PYTHON (15 FASES) =================
  {
    id: "python-1", course: "python", unit: 1, number: 1, title: "Diga olá ao Python", duration: 3, xp: 20,
    intro: "print() mostra mensagens na tela em Python.",
    heading: "Escreva em Python:",
    prompt: 'Mostrar "Oi!" na tela',
    tokens: ["print", "(", '"Oi!"', ")"],
    distractors: ["say", "echo"],
    hint: 'Monte print ( "Oi!" ).',
  },
  {
    id: "python-2", course: "python", unit: 1, number: 2, title: "Variáveis e tipos", duration: 3, xp: 20,
    intro: "Variáveis guardam valores usando o sinal de igual (=).",
    heading: "Crie a variável em Python:",
    prompt: "Guardar o número 10 na variável idade",
    tokens: ["idade", "=", "10"],
    distractors: ["int", "=="],
    hint: "Em Python não precisa declarar o tipo: idade = 10.",
  },
  {
    id: "python-3", course: "python", unit: 1, number: 3, title: "Contas e operadores", duration: 4, xp: 30,
    intro: "Você pode somar, multiplicar e guardar o resultado em uma variável.",
    heading: "Calcule em Python:",
    prompt: "Somar 8 + 4 na variável total e imprimir",
    tokens: ["total", "=", "8 + 4", "print(total)"],
    distractors: ["let", "echo(total)"],
    hint: "Primeiro total = 8 + 4, depois print(total).",
  },
  {
    id: "python-4", course: "python", unit: 2, number: 4, title: "Indentação e decisões (if)", duration: 4, xp: 35,
    intro: "Condições if em Python terminam a linha com dois pontos (:).",
    heading: "Monte a condição em Python:",
    prompt: 'Se nota >= 7, imprimir "Aprovado"',
    tokens: ["if", "nota >= 7:", 'print("Aprovado")'],
    distractors: ["nota >= 7 {", "then"],
    hint: 'Use if nota >= 7: seguido de print("Aprovado").',
  },
  {
    id: "python-5", course: "python", unit: 2, number: 5, title: "Listas de dados", duration: 5, xp: 45,
    intro: "Listas usam colchetes [ ] para armazenar vários valores em ordem.",
    heading: "Crie a lista em Python:",
    prompt: "Lista nums com 1, 2 e 3",
    tokens: ["nums", "=", "[", "1, 2, 3", "]"],
    distractors: ["{", "}", "list:"],
    hint: "Listas em Python usam colchetes: nums = [ 1, 2, 3 ].",
  },
  {
    id: "python-6", course: "python", unit: 2, number: 6, title: "Repetindo com for e range", duration: 5, xp: 50,
    intro: "for i in range(n): repete o bloco n vezes.",
    heading: "Monte o laço em Python:",
    prompt: "Repetir print(i) 3 vezes com range(3)",
    tokens: ["for", "i", "in", "range(3):", "print(i)"],
    distractors: ["while", "to", "range(3) {"],
    hint: "A estrutura é for i in range(3): print(i).",
  },
  {
    id: "python-7", course: "python", unit: 2, number: 7, title: "Dicionários (chave e valor)", duration: 5, xp: 60,
    intro: "Dicionários guardam pares de chave e valor entre chaves { }.",
    heading: "Monte o dicionário em Python:",
    prompt: 'Dicionário user com nome "Ana"',
    tokens: ["user", "=", "{", '"nome": "Ana"', "}"],
    distractors: ["[", "]", "=>"],
    hint: 'Use chaves { }: user = { "nome": "Ana" }.',
  },
  {
    id: "python-8", course: "python", unit: 3, number: 8, title: "Definindo funções (def)", duration: 6, xp: 75,
    intro: "Funções em Python começam com def e devolvem valores com return.",
    heading: "Crie a função em Python:",
    prompt: "Função dobrar(x) que retorna x * 2",
    tokens: ["def", "dobrar(x):", "return", "x * 2"],
    distractors: ["function", "dobrar(x) {", "echo"],
    hint: "Comece com def dobrar(x): e use return x * 2.",
  },
  {
    id: "python-9", course: "python", unit: 3, number: 9, title: "List Comprehension", duration: 6, xp: 85,
    intro: "List comprehension transforma listas em uma única linha concisa.",
    heading: "Monte a List Comprehension:",
    prompt: "Lista com x * 2 para x em range(4)",
    tokens: ["[", "x * 2", "for x in", "range(4)", "]"],
    distractors: ["{", "}", "while x in"],
    hint: "Coloque [ x * 2 for x in range(4) ].",
  },
  {
    id: "python-10", course: "python", unit: 3, number: 10, title: "Chefão: Rota em Flask", duration: 8, xp: 120,
    intro: "Chefão de Python! No Flask, @app.route conecta uma URL a uma função.",
    heading: "Crie a rota Flask:",
    prompt: 'Rota "/perfil" retornando "OK"',
    tokens: ['@app.route("/perfil")', "def", "perfil():", "return", '"OK"'],
    distractors: ["@route", "function", "print"],
    hint: 'Comece com @app.route("/perfil"), depois def perfil(): return "OK".',
  },

  // ================= JAVASCRIPT (15 FASES) =================
  {
    id: "javascript-1", course: "javascript", unit: 1, number: 1, title: "Diga olá com JavaScript", duration: 3, xp: 20,
    intro: "console.log() mostra mensagens no console do navegador.",
    heading: "Escreva em JavaScript:",
    prompt: 'Imprimir "Olá!" no console',
    tokens: ["console.log(", '"Olá!"', ");"],
    distractors: ["print(", "echo("],
    hint: 'Use console.log( "Olá!" );.',
  },
  {
    id: "javascript-2", course: "javascript", unit: 1, number: 2, title: "const e let", duration: 3, xp: 20,
    intro: "Use const para valores constantes que não mudam.",
    heading: "Declare a constante em JS:",
    prompt: 'Constante app com valor "Start"',
    tokens: ["const", "app", "=", '"Start";'],
    distractors: ["var", "def"],
    hint: 'Use const app = "Start";.',
  },
  {
    id: "javascript-3", course: "javascript", unit: 1, number: 3, title: "Template Strings", duration: 4, xp: 30,
    intro: "Template strings usam crases ` ` e ${variavel} para montar textos.",
    heading: "Monte a Template String:",
    prompt: 'Texto dinâmico "Oi, ${nome}"',
    tokens: ["const msg =", "`Oi,", "${nome}`", ";"],
    distractors: ['"Oi,', "'{nome}'"],
    hint: "Template strings usam crases: `Oi, ${nome}`.",
  },
  {
    id: "javascript-4", course: "javascript", unit: 2, number: 4, title: "Comparação estrita (===)", duration: 4, xp: 35,
    intro: "=== compara valor e tipo ao mesmo tempo em JavaScript.",
    heading: "Monte a condição estrita:",
    prompt: 'Se status === 200, executar bloco',
    tokens: ["if", "(", "status === 200", ")", "{ }"],
    distractors: ["status = 200", "status == 200", ":"],
    hint: "Use if ( status === 200 ) { }.",
  },
  {
    id: "javascript-5", course: "javascript", unit: 2, number: 5, title: "Arrays e método map", duration: 5, xp: 45,
    intro: "Arrays usam colchetes e o método .map() transforma cada item.",
    heading: "Crie o array em JavaScript:",
    prompt: "Constante nums com 10, 20 e 30",
    tokens: ["const", "nums", "=", "[10, 20, 30];"],
    distractors: ["{10, 20, 30};", "array"],
    hint: "Use const nums = [10, 20, 30];.",
  },
  {
    id: "javascript-6", course: "javascript", unit: 2, number: 6, title: "Arrow Functions", duration: 5, xp: 50,
    intro: "Arrow functions usam => para criar funções curtas e modernas.",
    heading: "Monte a Arrow Function:",
    prompt: "Função dobro(x) retornando x * 2",
    tokens: ["const", "dobro", "=", "(x)", "=>", "x * 2;"],
    distractors: ["function", "->", "return"],
    hint: "Use const dobro = (x) => x * 2;.",
  },
  {
    id: "javascript-7", course: "javascript", unit: 2, number: 7, title: "Selecionando o DOM", duration: 5, xp: 60,
    intro: "document.getElementById busca um elemento da página pelo seu id.",
    heading: "Selecione o elemento HTML:",
    prompt: 'Pegar elemento com id "btn"',
    tokens: ["const btn =", "document", ".getElementById(", '"btn"', ");"],
    distractors: ["window", ".getById(", "['btn']"],
    hint: 'Use document.getElementById("btn");.',
  },
  {
    id: "javascript-8", course: "javascript", unit: 3, number: 8, title: "Eventos de clique", duration: 6, xp: 75,
    intro: 'addEventListener("click", ...) reage quando o usuário clica.',
    heading: "Adicione o evento de clique:",
    prompt: 'Ouvir clique no botão btn',
    tokens: ["btn.", "addEventListener(", '"click",', "() => {}", ");"],
    distractors: ["onClick(", '"hover",', "listen("],
    hint: 'Use btn.addEventListener("click", () => {});.',
  },
  {
    id: "javascript-9", course: "javascript", unit: 3, number: 9, title: "Objetos e Desestruturação", duration: 6, xp: 85,
    intro: "Desestruturação extrai campos de um objeto direto para variáveis.",
    heading: "Desestruture o objeto:",
    prompt: "Extrair nome e email de user",
    tokens: ["const", "{", "nome, email", "}", "=", "user;"],
    distractors: ["[", "]", "from"],
    hint: "Use const { nome, email } = user;.",
  },
  {
    id: "javascript-10", course: "javascript", unit: 3, number: 10, title: "Chefão: Async / Await com Fetch", duration: 8, xp: 120,
    intro: "Chefão de JavaScript! Busque dados da API usando async e await fetch().",
    heading: "Monte a requisição assíncrona:",
    prompt: 'Buscar "/api" aguardando a resposta',
    tokens: ["async function", "ler()", "{", "const res =", "await", 'fetch("/api");', "}"],
    distractors: ["sync", "wait", 'get("/api");'],
    hint: 'Comece com async function ler() { e use await fetch("/api");.',
  },

  // ================= JAVA (15 FASES) =================
  {
    id: "java-1", course: "java", unit: 1, number: 1, title: "Olá, Java!", duration: 3, xp: 20,
    intro: "System.out.println() exibe uma linha no console em Java.",
    heading: "Escreva em Java:",
    prompt: 'Imprimir "Oi!" no console',
    tokens: ["System.out.println(", '"Oi!"', ");"],
    distractors: ["print(", "Console.Write("],
    hint: 'Monte System.out.println( "Oi!" );.',
  },
  {
    id: "java-2", course: "java", unit: 1, number: 2, title: "Tipagem forte", duration: 3, xp: 20,
    intro: "Em Java você declara o tipo antes da variável (ex: int).",
    heading: "Declare em Java:",
    prompt: "Variável inteira idade igual a 18",
    tokens: ["int", "idade", "=", "18;"],
    distractors: ["let", "string"],
    hint: "Use int idade = 18;.",
  },
  {
    id: "java-3", course: "java", unit: 1, number: 3, title: "Operações e String", duration: 4, xp: 30,
    intro: "Em Java, String sempre começa com S maiúsculo.",
    heading: "Declare a String em Java:",
    prompt: 'Texto curso com valor "Java"',
    tokens: ["String", "curso", "=", '"Java";'],
    distractors: ["string", "text"],
    hint: 'Comece com String (S maiúsculo).',
  },
  {
    id: "java-4", course: "java", unit: 2, number: 4, title: "Decisões com if / else", duration: 4, xp: 35,
    intro: "Em Java a condição fica entre parênteses e o bloco entre chaves.",
    heading: "Monte a condição em Java:",
    prompt: "Se pontos >= 10",
    tokens: ["if", "(", "pontos >= 10", ")", "{ }"],
    distractors: [":", "then"],
    hint: "Use if ( pontos >= 10 ) { }.",
  },
  {
    id: "java-5", course: "java", unit: 2, number: 5, title: "Laço for clássico", duration: 5, xp: 45,
    intro: "O laço for junta início, condição e incremento com ponto e vírgula.",
    heading: "Monte o laço for em Java:",
    prompt: "Repetir i de 0 até menor que 3",
    tokens: ["for", "(int i = 0;", "i < 3;", "i++)", "{ }"],
    distractors: ["in range(3)", "i--"],
    hint: "A ordem é for (int i = 0; i < 3; i++) { }.",
  },
  {
    id: "java-6", course: "java", unit: 2, number: 6, title: "Laço while", duration: 5, xp: 50,
    intro: "while continua executando enquanto a condição for verdadeira.",
    heading: "Monte o while em Java:",
    prompt: "Enquanto vidas > 0, diminuir vidas",
    tokens: ["while", "(vidas > 0)", "{", "vidas--;", "}"],
    distractors: ["for", "vidas++;", "stop"],
    hint: "Use while (vidas > 0) { vidas--; }.",
  },
  {
    id: "java-7", course: "java", unit: 2, number: 7, title: "Arrays em Java", duration: 5, xp: 60,
    intro: "Arrays em Java usam tipo[] e valores iniciais entre chaves { }.",
    heading: "Crie o array em Java:",
    prompt: "Array de inteiros notas com 8, 9, 10",
    tokens: ["int[]", "notas", "=", "{8, 9, 10};"],
    distractors: ["[8, 9, 10];", "var"],
    hint: "Em Java os valores iniciais do array vão entre {8, 9, 10};.",
  },
  {
    id: "java-8", course: "java", unit: 3, number: 8, title: "Métodos e retorno", duration: 6, xp: 75,
    intro: "Métodos que devolvem inteiros usam o tipo int na assinatura.",
    heading: "Crie o método em Java:",
    prompt: "Método somar(int a, int b) retornando a + b",
    tokens: ["static int", "somar(int a, int b)", "{", "return a + b;", "}"],
    distractors: ["void", "def", "print"],
    hint: "Use static int somar(int a, int b) { return a + b; }.",
  },
  {
    id: "java-9", course: "java", unit: 3, number: 9, title: "Orientação a Objetos: new", duration: 6, xp: 85,
    intro: "Instancie novos objetos de uma classe usando a palavra-chave new.",
    heading: "Instancie o objeto:",
    prompt: "Criar objeto p da classe Pessoa",
    tokens: ["Pessoa", "p", "=", "new", "Pessoa();"],
    distractors: ["create", "class", "Pessoa;"],
    hint: "Modelo: Pessoa p = new Pessoa();.",
  },
  {
    id: "java-10", course: "java", unit: 3, number: 10, title: "Chefão: Saída no método main", duration: 8, xp: 120,
    intro: "Chefão de Java! Todo programa Java começa dentro de public static void main.",
    heading: "Monte o método principal Java:",
    prompt: 'Método main imprimindo "Fim"',
    tokens: ["public static void", "main(String[] args)", "{", 'System.out.println("Fim");', "}"],
    distractors: ["public int", "def main()", 'print("Fim");'],
    hint: 'Use public static void main(String[] args) { System.out.println("Fim"); }.',
  },

  // ================= C# (10 FASES) =================
  {
    id: "csharp-1", course: "csharp", unit: 1, number: 1, title: "Seu primeiro olá em C#", duration: 3, xp: 20,
    intro: "Console.WriteLine() mostra uma mensagem no terminal em C#.",
    heading: "Escreva em C#:",
    prompt: 'Mostrar "Oi!" no console',
    tokens: ["Console.WriteLine(", '"Oi!"', ");"],
    distractors: ["print(", "System.out.println("],
    hint: 'Use Console.WriteLine( "Oi!" );.',
  },
  {
    id: "csharp-2", course: "csharp", unit: 1, number: 2, title: "Textos e booleanos", duration: 3, xp: 20,
    intro: "bool guarda true ou false em C#.",
    heading: "Declare o booleano em C#:",
    prompt: "Variável ativo verdadeira (true)",
    tokens: ["bool", "ativo", "=", "true;"],
    distractors: ["boolean", "True;"],
    hint: "Em C#, bool e true são minúsculos: bool ativo = true;.",
  },
  {
    id: "csharp-3", course: "csharp", unit: 1, number: 3, title: "Inferência com var", duration: 4, xp: 30,
    intro: "var deixa o compilador descobrir o tipo automaticamente.",
    heading: "Declare com var em C#:",
    prompt: 'Variável curso com valor "C#"',
    tokens: ["var", "curso", "=", '"C#";'],
    distractors: ["let", "const"],
    hint: 'Use var curso = "C#";.',
  },
  {
    id: "csharp-4", course: "csharp", unit: 2, number: 4, title: "Decisões if / else", duration: 4, xp: 35,
    intro: "if / else escolhe o caminho do programa conforme a condição.",
    heading: "Monte a condição em C#:",
    prompt: "Se pontos >= 10, senão (else)",
    tokens: ["if", "(pontos >= 10)", "{ }", "else", "{ }"],
    distractors: ["elif", "otherwise"],
    hint: "Use if (pontos >= 10) { } else { }.",
  },
  {
    id: "csharp-5", course: "csharp", unit: 2, number: 5, title: "Interpolação com $", duration: 5, xp: 45,
    intro: 'Colocar $ antes das aspas permite usar {variavel} dentro do texto.',
    heading: "Monte a interpolação C#:",
    prompt: 'Imprimir "Oi, {nome}" usando $',
    tokens: ["Console.WriteLine(", '$"Oi, {nome}"', ");"],
    distractors: ['`Oi, ${nome}`', '"Oi, nome"'],
    hint: 'Use $"Oi, {nome}" dentro de Console.WriteLine(...);.',
  },
  {
    id: "csharp-6", course: "csharp", unit: 2, number: 6, title: "Percorrendo com foreach", duration: 5, xp: 50,
    intro: "foreach visita cada item de uma coleção automaticamente.",
    heading: "Monte o foreach em C#:",
    prompt: "Percorrer cada item t em tags",
    tokens: ["foreach", "(var t", "in", "tags)", "{ Console.WriteLine(t); }"],
    distractors: ["for", "of", "range(tags)"],
    hint: "Use foreach (var t in tags) { Console.WriteLine(t); }.",
  },
  {
    id: "csharp-7", course: "csharp", unit: 2, number: 7, title: "Coleções com List<T>", duration: 5, xp: 60,
    intro: "List<string> cria uma lista dinâmica e .Add() insere itens.",
    heading: "Adicione na lista em C#:",
    prompt: 'Adicionar "Alex" na lista nomes',
    tokens: ["nomes", ".Add(", '"Alex"', ");"],
    distractors: [".push(", ".append(", "=>"],
    hint: 'Use nomes.Add("Alex");.',
  },
  {
    id: "csharp-8", course: "csharp", unit: 3, number: 8, title: "Switch Expression moderno", duration: 6, xp: 75,
    intro: "Switch expression mapeia casos usando => e _ para o caso padrão.",
    heading: "Monte o switch expression:",
    prompt: 'Caso 1 retorna "Fácil", padrão _ retorna "Outro"',
    tokens: ["nivel switch {", '1 => "Fácil",', '_ => "Outro"', "}"],
    distractors: ["case 1:", "default:", "=>"],
    hint: 'Dentro de nivel switch { }, coloque 1 => "Fácil", _ => "Outro".',
  },
  {
    id: "csharp-9", course: "csharp", unit: 3, number: 9, title: "LINQ: Filtrando listas", duration: 6, xp: 85,
    intro: "O método .Where() do LINQ filtra coleções com expressões lambda.",
    heading: "Filtre com LINQ:",
    prompt: "Filtrar notas maiores ou iguais a 7",
    tokens: ["var altos =", "notas", ".Where(", "n => n >= 7", ");"],
    distractors: [".Filter(", "n == 7", "def"],
    hint: "Use notas.Where(n => n >= 7);.",
  },
  {
    id: "csharp-10", course: "csharp", unit: 3, number: 10, title: "Chefão: Classe e Propriedade", duration: 8, xp: 120,
    intro: "Chefão de C#! Propriedades automáticas usam { get; set; }.",
    heading: "Crie a propriedade em C#:",
    prompt: "Propriedade pública inteira chamada Id",
    tokens: ["public", "int", "Id", "{ get; set; }"],
    distractors: ["private", "string", "(get, set)", "return"],
    hint: "Ordem: public int Id { get; set; }.",
  },

  // ================= C++ (10 FASES) =================
  {
    id: "cpp-1", course: "cpp", unit: 1, number: 1, title: "Olá, C++!", duration: 3, xp: 20,
    intro: "std::cout envia texto para o console com o operador <<.",
    heading: "Escreva em C++:",
    prompt: 'Mostrar "Oi!" com std::cout',
    tokens: ["std::cout", "<<", '"Oi!";'],
    distractors: [">>", "print("],
    hint: 'Use std::cout << "Oi!";.',
  },
  {
    id: "cpp-2", course: "cpp", unit: 1, number: 2, title: "Tipos numéricos", duration: 3, xp: 20,
    intro: "double guarda números decimais com alta precisão em C++.",
    heading: "Declare em C++:",
    prompt: "Variável decimal nota igual a 9.5",
    tokens: ["double", "nota", "=", "9.5;"],
    distractors: ["int", "string"],
    hint: "Para números com vírgula/ponto, use double nota = 9.5;.",
  },
  {
    id: "cpp-3", course: "cpp", unit: 1, number: 3, title: "Entrada com std::cin", duration: 4, xp: 30,
    intro: "std::cin lê o teclado usando as setas >> apontando para a variável.",
    heading: "Leia dados em C++:",
    prompt: "Ler entrada do usuário para idade",
    tokens: ["std::cin", ">>", "idade;"],
    distractors: ["<<", "std::cout", "input("],
    hint: "Use std::cin >> idade;.",
  },
  {
    id: "cpp-4", course: "cpp", unit: 2, number: 4, title: "Operadores lógicos (&& e ||)", duration: 4, xp: 35,
    intro: "&& significa E: só é verdadeiro quando os dois lados são verdadeiros.",
    heading: "Monte a condição em C++:",
    prompt: "Se vidas > 0 E energia > 0",
    tokens: ["if", "(vidas > 0", "&&", "energia > 0)", "{ }"],
    distractors: ["||", "and", ":"],
    hint: "Use && entre as duas comparações.",
  },
  {
    id: "cpp-5", course: "cpp", unit: 2, number: 5, title: "Laço for em C++", duration: 5, xp: 45,
    intro: "O laço for em C++ controla início, parada e passo entre parênteses.",
    heading: "Monte o laço for em C++:",
    prompt: "Repetir i de 0 até menor que 5",
    tokens: ["for", "(int i = 0;", "i < 5;", "i++)", "{ }"],
    distractors: ["in range(5)", "while"],
    hint: "Use for (int i = 0; i < 5; i++) { }.",
  },
  {
    id: "cpp-6", course: "cpp", unit: 2, number: 6, title: "Bibliotecas (#include)", duration: 5, xp: 50,
    intro: "#include importa recursos padrão como <iostream> para entrada e saída.",
    heading: "Inclua a biblioteca:",
    prompt: "Incluir iostream no topo do arquivo",
    tokens: ["#include", "<iostream>"],
    distractors: ["import", '"iostream.py"', ";"],
    hint: "Diretivas #include não levam ponto e vírgula.",
  },
  {
    id: "cpp-7", course: "cpp", unit: 2, number: 7, title: "Vetores dinâmicos (std::vector)", duration: 5, xp: 60,
    intro: "std::vector cresce dinamicamente e adiciona itens com .push_back().",
    heading: "Adicione ao vector:",
    prompt: "Inserir 100 no fim de pontos",
    tokens: ["pontos", ".push_back(", "100", ");"],
    distractors: [".add(", ".append(", "=>"],
    hint: "Use pontos.push_back(100);.",
  },
  {
    id: "cpp-8", course: "cpp", unit: 3, number: 8, title: "Referências (&)", duration: 6, xp: 75,
    intro: "O símbolo & cria uma referência que altera a variável original sem copiá-la.",
    heading: "Passe por referência:",
    prompt: "Função dobrar recebendo int& n",
    tokens: ["void", "dobrar(", "int& n", ")", "{ n *= 2; }"],
    distractors: ["int* n", "ref n", "return"],
    hint: "Use void dobrar(int& n) { n *= 2; }.",
  },
  {
    id: "cpp-9", course: "cpp", unit: 3, number: 9, title: "Ponteiros básicos (*)", duration: 6, xp: 85,
    intro: "Ponteiros int* guardam o endereço de memória obtido com &x.",
    heading: "Crie o ponteiro em C++:",
    prompt: "Ponteiro ptr guardando o endereço de x",
    tokens: ["int*", "ptr", "=", "&x;"],
    distractors: ["int&", "*x;", "ref"],
    hint: "Use int* ptr = &x;.",
  },
  {
    id: "cpp-10", course: "cpp", unit: 3, number: 10, title: "Chefão: Encerrando int main()", duration: 8, xp: 120,
    intro: "Chefão de C++! Todo programa inicia em int main() e retorna 0 ao finalizar sem erros.",
    heading: "Monte a função main() em C++:",
    prompt: 'Imprimir "Fim" e retornar 0',
    tokens: ["int main()", "{", 'std::cout << "Fim";', "return 0;", "}"],
    distractors: ["void main()", "Console.WriteLine", "return true;"],
    hint: 'Dentro de int main() { }, use std::cout << "Fim"; e return 0;.',
  },
];

const additionalLessonContent = {
  node: [
    { title: "Variáveis no servidor", intro: "Node.js executa JavaScript fora do navegador. Variáveis const guardam valores que não serão reatribuídos.", prompt: 'Guardar "Olá!" em mensagem', tokens: ['const mensagem =', '"Olá!";'], distractors: ["var:", "print("], hint: 'Use const mensagem = "Olá!";.' },
    { title: "Importando módulos", intro: "Módulos nativos, como node:http, oferecem recursos do próprio Node.js.", prompt: "Importar o módulo HTTP como http", tokens: ["const http =", 'require("node:http");'], distractors: ['import("browser")', "include http;"], hint: 'A forma comum é const http = require("node:http");.' },
    { title: "Criando um servidor", intro: "O módulo HTTP pode criar um servidor que responde às requisições recebidas.", prompt: 'Servidor que responde "OK"', tokens: ["const servidor = http.createServer(", "(req, res) => {", 'res.end("OK");', "});"], distractors: ["http.openServer(", "return res;"], hint: 'Use http.createServer((req, res) => { res.end("OK"); });.' },
    { title: "Respondendo a uma rota", intro: "A requisição recebida informa o caminho em req.url. Você pode responder apenas quando ele corresponder à rota desejada.", prompt: 'Se req.url for "/", responder "Oi"', tokens: ['if (req.url === "/") {', 'res.end("Oi");', "}"], distractors: ['if (req.path = "/")', "res.sendHTML("], hint: 'Compare req.url com "/" e responda usando res.end("Oi").' },
    { title: "Iniciando a aplicação", intro: "O método listen inicia o servidor na porta escolhida para receber conexões.", prompt: "Iniciar servidor na porta 3000", tokens: ["servidor.listen(", "3000", ");"], distractors: ["servidor.start(", "port = 3000"], hint: "Finalize com servidor.listen(3000);." },
  ],
  typescript: [
    { title: "Tipos para texto", intro: "TypeScript permite declarar o tipo de uma variável para detectar incompatibilidades antes da execução.", prompt: 'Declarar nome como string com valor "Ana"', tokens: ["const nome:", "string =", '"Ana";'], distractors: ["text =", "number ="], hint: 'Escreva const nome: string = "Ana";.' },
    { title: "Números tipados", intro: "Use number para indicar que uma variável contém um número.", prompt: "Declarar pontos como number iniciando em zero", tokens: ["let pontos:", "number =", "0;"], distractors: ["string =", "boolean ="], hint: "Use let pontos: number = 0;." },
    { title: "Funções com tipos", intro: "Os tipos dos parâmetros e do retorno tornam o contrato de uma função explícito.", prompt: "Função somar recebe dois number e retorna number", tokens: ["function somar(a: number, b: number): number {", "return a + b;", "}"], distractors: ["def somar(int a)", "return a * b;"], hint: "Declare os dois parâmetros como number e também o retorno." },
    { title: "Modelando objetos", intro: "Uma interface descreve as propriedades que um objeto deve possuir.", prompt: "Interface Usuario com propriedade id numérica", tokens: ["interface Usuario {", "id: number;", "}"], distractors: ["class Usuario =", "id: string;"], hint: "Dentro de interface Usuario, declare id: number;." },
    { title: "Chefão: listas tipadas", intro: "O sufixo [] declara uma lista cujos itens devem seguir o tipo indicado.", prompt: "Lista ids tipada como number[] com valores 1 e 2", tokens: ["const ids: number[] =", "[1, 2];"], distractors: ["const ids: string[] =", "(1, 2);"], hint: "Use const ids: number[] = [1, 2];." },
  ],
  php: [
    { title: "Criando variáveis", intro: "Em PHP, nomes de variáveis começam com o símbolo $. A atribuição usa o sinal de igual.", prompt: 'Guardar "Ana" na variável nome', tokens: ["$nome =", '"Ana";'], distractors: ["nome :=", "let nome ="], hint: 'Escreva $nome = "Ana";.' },
    { title: "Exibindo uma mensagem", intro: "O comando echo envia texto para a saída da página.", prompt: 'Exibir "Olá, mundo!"', tokens: ["echo", '"Olá, mundo!";'], distractors: ["console.log(", "print:"], hint: 'Use echo "Olá, mundo!";.' },
    { title: "Arrays associativos", intro: "Arrays associativos relacionam uma chave, como nome, ao seu valor.", prompt: 'Array usuario com chave "nome" e valor "Ana"', tokens: ['$usuario = [', '"nome" => "Ana"', "];"], distractors: ["usuario = {", '"nome": "Ana"'], hint: 'Use $usuario = ["nome" => "Ana"];.' },
    { title: "Funções reutilizáveis", intro: "Uma função pode receber parâmetros e devolver um resultado com return.", prompt: "Função somar que retorna a soma de a e b", tokens: ["function somar($a, $b) {", "return $a + $b;", "}"], distractors: ["def somar(a, b):", "echo $a - $b;"], hint: "Coloque return $a + $b; dentro da função." },
    { title: "Chefão: condições", intro: "Use if para executar código apenas quando uma condição for verdadeira.", prompt: 'Se idade for pelo menos 18, exibir "Maior"', tokens: ["if ($idade >= 18) {", 'echo "Maior";', "}"], distractors: ["when idade > 18:", 'echo "Menor";'], hint: 'A condição fica em if (...). Dentro dela, use echo "Maior";.' },
  ],
  bash: [
    { title: "Seu primeiro comando", intro: "O comando echo escreve uma mensagem no terminal.", prompt: 'Mostrar "Olá, mundo!" no terminal', tokens: ["echo", '"Olá, mundo!"'], distractors: ["say", "console.log("], hint: 'Digite echo "Olá, mundo!".' },
    { title: "Variáveis no Shell", intro: "No Bash, atribua valores sem espaços em torno do sinal de igual.", prompt: 'Atribuir "Ana" à variável nome', tokens: ['nome="Ana"'], distractors: ['nome = "Ana"', "set nome"], hint: 'A sintaxe é nome="Ana", sem espaços ao redor de =.' },
    { title: "Usando uma variável", intro: "O símbolo $ expande o valor armazenado em uma variável no Bash.", prompt: 'Exibir "Olá, Ana" usando a variável nome', tokens: ["echo", '"Olá, $nome"'], distractors: ['echo("Olá, nome")', "print $nome"], hint: 'Inclua $nome dentro do texto entre aspas.' },
    { title: "Repetindo comandos", intro: "O laço for percorre uma lista e executa os comandos para cada item.", prompt: 'Para cada arquivo .txt, exibir o nome', tokens: ["for arquivo in *.txt;", "do", 'echo "$arquivo"', ";", "done"], distractors: ["foreach arquivo *.txt", "print arquivo"], hint: 'Use for arquivo in *.txt; do ...; done.' },
    { title: "Chefão: verificando arquivos", intro: "O teste -f verifica se um caminho aponta para um arquivo existente.", prompt: 'Se dados.txt existir, exibir "Encontrado"', tokens: ['if [ -f "dados.txt" ];', "then", 'echo "Encontrado"', ";", "fi"], distractors: ["if exists dados.txt", "test -d"], hint: 'Combine if [ -f "dados.txt" ]; then ...; fi.' },
  ],
  sql: [
    { title: "Lendo uma tabela", intro: "SELECT escolhe as colunas que você quer consultar e FROM indica a tabela.", prompt: "Consultar a coluna nome da tabela usuarios", tokens: ["SELECT nome", "FROM usuarios;"], distractors: ["GET nome FROM", "SHOW usuarios.nome"], hint: "Comece com SELECT nome e indique FROM usuarios;." },
    { title: "Filtrando resultados", intro: "WHERE limita os resultados às linhas que atendem a uma condição.", prompt: "Buscar usuários ativos", tokens: ["SELECT nome FROM usuarios", "WHERE ativo = 1;"], distractors: ["FILTER ativo = 1", "ORDER ativo"], hint: "Acrescente WHERE ativo = 1 à consulta." },
    { title: "Ordenando dados", intro: "ORDER BY organiza os resultados por uma coluna. ASC indica ordem crescente.", prompt: "Ordenar usuários pelo nome em ordem crescente", tokens: ["SELECT nome FROM usuarios", "ORDER BY nome ASC;"], distractors: ["SORT nome UP", "GROUP BY nome"], hint: "Use ORDER BY nome ASC;." },
    { title: "Inserindo um registro", intro: "INSERT INTO adiciona uma linha e VALUES fornece os valores das colunas.", prompt: 'Inserir "Bia" na coluna nome de usuarios', tokens: ["INSERT INTO usuarios (nome)", 'VALUES ("Bia");'], distractors: ["ADD usuarios nome", "SET nome = Bia"], hint: 'Use INSERT INTO usuarios (nome) VALUES ("Bia");.' },
    { title: "Chefão: atualizando dados", intro: "UPDATE altera registros. WHERE seleciona quais linhas serão modificadas.", prompt: 'Alterar o nome para "Ana" somente no usuário id 2', tokens: ['UPDATE usuarios SET nome = "Ana"', "WHERE id = 2;"], distractors: ["INSERT nome = Ana", "ORDER BY id = 2"], hint: 'Use UPDATE ... SET ... e não esqueça WHERE id = 2.' },
  ],
  frontend: [
    { title: "Estrutura semântica", intro: "Elementos semânticos como main e h1 ajudam a organizar e tornar a página compreensível.", prompt: 'Título "Bem-vindo" dentro de main', tokens: ["<main>", "<h1>", "Bem-vindo", "</h1>", "</main>"], distractors: ["<footer>", "<title>"], hint: "Coloque o h1 dentro do elemento main." },
    { title: "Estilos de um cartão", intro: "Seletores CSS escolhem elementos e propriedades como padding controlam o espaçamento interno.", prompt: "Aplicar 16px de espaçamento interno em .card", tokens: [".card {", "padding:", "16px;", "}"], distractors: ["#card (", "margin-in: 16px;"], hint: "Use .card { padding: 16px; }." },
    { title: "Botões acessíveis", intro: "Um botão nativo pode ser acionado por teclado e deve ter um texto que explique sua ação.", prompt: 'Botão com texto "Enviar"', tokens: ['<button type="button">', "Enviar", "</button>"], distractors: ["<div onclick>", "<input>Enviar"], hint: 'Use um elemento button e inclua o texto Enviar.' },
    { title: "Reagindo a cliques", intro: "JavaScript pode escutar eventos para responder às ações de quem usa a interface.", prompt: "Ao clicar em botao, executar salvar", tokens: ['botao.addEventListener("click",', "salvar", ");"], distractors: ['botao.listen("tap"', "onclick = salvar()"], hint: 'Use addEventListener com o evento "click".' },
    { title: "Chefão: atualizando a página", intro: "Selecione um elemento e atualize seu textContent para mudar o texto exibido.", prompt: 'Definir o texto do elemento #titulo como "Olá"', tokens: ['document.querySelector("#titulo")', '.textContent = "Olá";'], distractors: ["document.getText(", ".innerHTML = #titulo"], hint: 'Selecione #titulo e atribua "Olá" a textContent.' },
  ],
  backend: [
    { title: "Rotas de uma API", intro: "Uma rota conecta um endereço HTTP a uma ação do servidor.", prompt: 'Rota GET "/status" que envia JSON com ok true', tokens: ['app.get("/status",', "(req, res) => {", "res.json({ ok: true });", "});"], distractors: ['app.page("/status"', "res.sendHTML(true);"], hint: 'Registre a rota com app.get e responda usando res.json.' },
    { title: "Respostas HTTP", intro: "Códigos HTTP comunicam o resultado da requisição. 200 indica sucesso.", prompt: 'Enviar status 200 e JSON com ok true', tokens: ["res.status(200)", ".json({ ok: true });"], distractors: ["res.code(200).html(", "status = true"], hint: "Encadeie res.status(200).json(...)." },
    { title: "Validando entradas", intro: "Valide os dados recebidos antes de usá-los e informe um erro adequado.", prompt: 'Se email estiver vazio, retornar status 400', tokens: ["if (!email) {", "return res.status(400).json({ erro: true });", "}"], distractors: ["unless email:", "res.status(200).json"], hint: "Teste !email e retorne uma resposta com status 400." },
    { title: "Configuração segura", intro: "Variáveis de ambiente guardam configurações fora do código-fonte.", prompt: "Ler a porta de PORT ou usar 3000", tokens: ["const porta =", "process.env.PORT || 3000;"], distractors: ["const porta = secrets.txt", "process.env = 3000"], hint: "Use process.env.PORT com 3000 como valor alternativo." },
    { title: "Chefão: JSON no servidor", intro: "Um middleware de JSON permite que a aplicação interprete corpos de requisição enviados nesse formato.", prompt: "Ativar leitura de JSON no Express", tokens: ["app.use(", "express.json()", ");"], distractors: ["app.readJSON()", "express.use(app);"], hint: "Registre express.json() com app.use(...)." },
  ],
  database: [
    { title: "Criando uma tabela", intro: "CREATE TABLE define uma tabela. NOT NULL exige um valor para a coluna.", prompt: "Criar tabela usuarios com id inteiro e nome obrigatório", tokens: ["CREATE TABLE usuarios (", "id INTEGER PRIMARY KEY,", "nome TEXT NOT NULL", ");"], distractors: ["MAKE usuarios {", "nome OPTIONAL"], hint: "Defina usuarios com id como chave primária e nome TEXT NOT NULL." },
    { title: "Salvando registros", intro: "INSERT INTO inclui um novo registro na tabela escolhida.", prompt: 'Salvar um usuário com nome "Ana"', tokens: ["INSERT INTO usuarios (nome)", 'VALUES ("Ana");'], distractors: ["SAVE usuarios nome", "UPDATE nome = Ana"], hint: 'Use INSERT INTO usuarios (nome) VALUES ("Ana");.' },
    { title: "Buscando por identificador", intro: "Uma chave primária identifica um registro. WHERE restringe a consulta ao id desejado.", prompt: "Buscar o nome do usuário com id 1", tokens: ["SELECT nome FROM usuarios", "WHERE id = 1;"], distractors: ["SELECT id = 1 nome", "FIND usuarios"], hint: "Filtre a consulta com WHERE id = 1." },
    { title: "Alterando registros", intro: "UPDATE modifica dados existentes; sempre revise a condição WHERE antes de executar.", prompt: 'Mudar para "Bia" o nome do usuário id 1', tokens: ['UPDATE usuarios SET nome = "Bia"', "WHERE id = 1;"], distractors: ["INSERT INTO usuarios Bia", "UPDATE usuarios ALL"], hint: 'Atualize nome e restrinja com WHERE id = 1.' },
    { title: "Chefão: removendo com critério", intro: "DELETE remove registros. Sem WHERE, a operação pode afetar todas as linhas.", prompt: "Remover somente o usuário com id 1", tokens: ["DELETE FROM usuarios", "WHERE id = 1;"], distractors: ["DROP DATABASE usuarios", "DELETE ALL"], hint: "Use DELETE FROM usuarios WHERE id = 1;." },
  ],
  ai: [
    { title: "Descrevendo uma entrada", intro: "Sistemas de IA recebem dados de entrada e produzem uma saída. Comece identificando o texto recebido.", prompt: 'Guardar "Este filme foi ótimo" em texto', tokens: ['texto =', '"Este filme foi ótimo"'], distractors: ["texto = output", "input -> texto"], hint: 'Atribua a frase a texto usando texto = "...".' },
    { title: "Aprendizado supervisionado", intro: "No aprendizado supervisionado, exemplos e rótulos ajudam o modelo a aprender padrões.", prompt: "Treinar modelo com textos e rotulos", tokens: ["modelo.fit(", "textos,", "rotulos", ")"], distractors: ["modelo.guess(rotulos)", "fit modelo texts"], hint: "A chamada é modelo.fit(textos, rotulos)." },
    { title: "Gerando previsões", intro: "Depois do treinamento, predict pode estimar um rótulo para um novo exemplo.", prompt: "Prever o rótulo de novo_texto", tokens: ["predicao =", "modelo.predict([novo_texto])"], distractors: ["modelo.fit([novo_texto])", "predict = rotulos"], hint: "Guarde o resultado de modelo.predict([novo_texto]) em predicao." },
    { title: "Escrevendo instruções claras", intro: "Um prompt claro define a tarefa. Mesmo assim, respostas de IA precisam ser verificadas.", prompt: 'Criar um prompt para resumir sem inventar fatos', tokens: ['prompt =', '"Resuma o texto sem inventar fatos."'], distractors: ["prompt = resposta", '"Invente informações."'], hint: "Diga explicitamente para resumir e não inventar fatos." },
    { title: "Chefão: revisão humana", intro: "IA pode errar. Este exemplo usa uma função ilustrativa para representar a revisão de fontes antes de publicar.", prompt: "Revisar resposta antes de publicar", tokens: ["resposta_revisada =", "revisar_com_fontes(resposta)"], distractors: ["publicar_sem_revisar(resposta)", "resposta = verdade"], hint: "Passe a resposta por uma revisão de fontes antes de publicar." },
  ],
  git: [
    { title: "Iniciando um repositório", intro: "git init cria um repositório Git vazio na pasta atual.", prompt: "Iniciar um repositório", tokens: ["git", "init"], distractors: ["git start", "git create"], hint: "O comando é git init." },
    { title: "Conferindo mudanças", intro: "git status mostra arquivos modificados e o estado da área de preparação.", prompt: "Ver o estado do repositório", tokens: ["git", "status"], distractors: ["git check", "git log --all"], hint: "Use git status." },
    { title: "Preparando um arquivo", intro: "git add coloca as alterações escolhidas na área de preparação para o próximo commit.", prompt: "Preparar app.py", tokens: ["git add", "app.py"], distractors: ["git commit app.py", "git stage --all"], hint: "Use git add seguido do nome do arquivo." },
    { title: "Registrando uma versão", intro: "git commit cria um registro das mudanças preparadas. Uma mensagem curta descreve o que mudou.", prompt: 'Criar commit com mensagem "primeira versao"', tokens: ["git commit -m", '"primeira versao"'], distractors: ["git save -t", "git push -m"], hint: 'Use git commit -m "primeira versao".' },
    { title: "Chefão: enviando mudanças", intro: "git push envia commits para um repositório remoto configurado.", prompt: "Enviar a branch main para origin", tokens: ["git push", "origin", "main"], distractors: ["git pull origin main", "git send main"], hint: "O comando é git push origin main." },
  ],
  games: [
    { title: "Contando pontos", intro: "Uma variável pode representar a pontuação atual do jogo.", prompt: "Criar pontos iniciando em zero", tokens: ["let pontos =", "0;"], distractors: ["score := 0", "const pontos = undefined"], hint: "Declare let pontos = 0;." },
    { title: "Atualizando a pontuação", intro: "O operador += soma um valor à variável sem precisar repeti-la dos dois lados.", prompt: "Adicionar um ponto a pontos", tokens: ["pontos", "+=", "1;"], distractors: ["pontos =- 1;", "pontos == 1"], hint: "Use pontos += 1;." },
    { title: "Verificando o fim do jogo", intro: "Uma condição pode encerrar a partida quando não restarem vidas.", prompt: "Se vidas forem zero, marcar gameOver como true", tokens: ["if (vidas === 0) {", "gameOver = true;", "}"], distractors: ["if vidas = 0 then", "gameOver == true"], hint: "Compare vidas com zero usando === dentro de if." },
    { title: "Movimento aleatório", intro: "Math.random gera um número entre zero e um, útil para variar posições no jogo.", prompt: "Sortear uma posição x dentro da largura", tokens: ["const x =", "Math.random() * largura;"], distractors: ["Math.round(largura)", "random.x = largura"], hint: "Multiplique Math.random() por largura." },
    { title: "Chefão: próximo quadro", intro: "requestAnimationFrame agenda a atualização do jogo para o próximo quadro do navegador.", prompt: "Agendar a função atualizar", tokens: ["requestAnimationFrame(", "atualizar", ");"], distractors: ["setFrame(atualizar)", "requestAnimation(atualizar)"], hint: "Passe atualizar para requestAnimationFrame(...)." },
  ],
};

const additionalLessons = Object.entries(additionalLessonContent).flatMap(([courseId, courseLessons]) =>
  courseLessons.map((lesson, index) => ({
    ...lesson,
    id: `${courseId}-${index + 1}`,
    course: courseId,
    unit: Math.ceil((index + 1) / 2),
    number: index + 1,
    duration: index === 4 ? 6 : 4,
    xp: [20, 25, 30, 35, 50][index],
    heading: `Monte a solução em ${courses.find((course) => course.id === courseId).name}:`,
  }))
);

lessons.push(...additionalLessons);

const advancedLessonContent = {
  html: [
    { title: "Formulário acessível", prompt: 'Associar o rótulo "E-mail" ao campo email', tokens: ["<label", 'for="email">', "E-mail", "</label>", '<input id="email" type="email">'], hint: "Conecte o label ao input usando o mesmo valor em for e id.", distractors: ["<span>", 'for="nome"'] },
    { title: "Validação no navegador", prompt: "Campo de senha obrigatório com mínimo de 8 caracteres", tokens: ['<input type="password"', "required", "minlength=\"8\"", ">"], hint: "Combine required com minlength=\"8\" no campo de senha.", distractors: ["type=\"text\"", "maxlength=\"1\""] },
    { title: "Carregamento de imagem", prompt: 'Imagem do arquivo paisagem.jpg com texto alternativo e lazy loading', tokens: ["<img", 'src="paisagem.jpg"', 'alt="Paisagem"', 'loading="lazy"', ">"], hint: "Use alt descritivo e loading=\"lazy\" na imagem.", distractors: ['alt=""', 'loading="eager"'] },
    { title: "Dados de acessibilidade", prompt: 'Botão com rótulo acessível "Fechar menu"', tokens: ['<button type="button"', 'aria-label="Fechar menu"', ">", "×", "</button>"], hint: "Use aria-label para fornecer o nome acessível do botão.", distractors: ["aria-hidden=\"true\"", "<div>"] },
    { title: "Desafio final: página semântica", prompt: "Montar artigo com título, parágrafo e link", tokens: ["<article>", "<h2>", "Novidades", "</h2>", "<p>", "Leia mais", "</p>", '<a href="/novidades">', "Abrir", "</a>", "</article>"], hint: "Agrupe o conteúdo em article e use h2, p e um link com href.", distractors: ["<font>", "href=\"#\""] },
  ],
  css: [
    { title: "Variáveis de tema", prompt: "Definir --cor-destaque como purple em :root", tokens: [":root {", "--cor-destaque:", "purple;", "}"], hint: "Variáveis CSS começam com dois hifens e são lidas com var().", distractors: ["$cor-destaque:", "color ="] },
    { title: "Grade responsiva avançada", prompt: "Criar colunas automáticas com mínimo de 220px", tokens: [".grade {", "display: grid;", "grid-template-columns:", "repeat(auto-fit, minmax(220px, 1fr));", "}"], hint: "Combine repeat, auto-fit e minmax para adaptar a grade.", distractors: ["float: left;", "display: inline;"] },
    { title: "Estados de foco", prompt: "Exibir contorno visível ao focar um botão pelo teclado", tokens: ["button:focus-visible {", "outline:", "3px solid purple;", "}"], hint: "Use :focus-visible e mantenha um outline perceptível.", distractors: ["outline: none;", "button:hover {"] },
    { title: "Movimento acessível", prompt: "Desativar animação quando o usuário prefere movimento reduzido", tokens: ["@media (prefers-reduced-motion: reduce) {", "*, *::before, *::after {", "animation-duration: 0.01ms;", "} }"], hint: "A media query prefers-reduced-motion permite respeitar essa preferência.", distractors: ["@media (max-width: 1px)", "animation: infinite;"] },
    { title: "Desafio final: layout adaptável", prompt: "Usar duas colunas acima de 800px e uma abaixo", tokens: [".painel {", "display: grid;", "grid-template-columns: 1fr 1fr;", "}", "@media (max-width: 800px) {", ".painel {", "grid-template-columns: 1fr;", "} }"], hint: "Defina o layout padrão em duas colunas e sobrescreva no breakpoint.", distractors: ["position: fixed;", "grid-template-rows: 1fr;"] },
  ],
  python: [
    { title: "Tratando erros de conversão", prompt: "Converter entrada para inteiro e tratar ValueError", tokens: ["try:", "idade = int(entrada)", "except ValueError:", 'print("Digite um número")'], hint: "Coloque a conversão em try e trate ValueError no except.", distractors: ["catch ValueError:", "finally:"] },
    { title: "Compreensão de dicionário", prompt: "Criar dicionário nome → tamanho do nome", tokens: ["tamanhos = {", "nome: len(nome)", "for nome in nomes", "}"], hint: "Use uma compreensão com chave nome e valor len(nome).", distractors: ["tamanhos = [", "while nome in nomes"] },
    { title: "Geradores", prompt: "Criar função que produz os quadrados de uma lista", tokens: ["def quadrados(valores):", "for valor in valores:", "yield valor ** 2"], hint: "yield produz valores sob demanda dentro do laço.", distractors: ["return valores ** 2", "function quadrados()"] },
    { title: "Arquivos com segurança", prompt: "Abrir dados.txt para leitura UTF-8 usando with", tokens: ['with open("dados.txt", encoding="utf-8") as arquivo:', "conteudo = arquivo.read()"], hint: "with fecha o arquivo automaticamente ao sair do bloco.", distractors: ["open.close('dados.txt')", "tryRead(arquivo)"] },
    { title: "Desafio final: recursão", prompt: "Definir fatorial com caso-base para n igual a zero", tokens: ["def fatorial(n):", "if n == 0:", "return 1", "return n * fatorial(n - 1)"], hint: "Resolva n == 0 antes de chamar fatorial com n - 1.", distractors: ["return n + fatorial(n)", "while n == 0:"] },
  ],
  javascript: [
    { title: "Capturando falhas assíncronas", prompt: "Buscar dados e tratar falha com catch", tokens: ["async function carregar() {", "try {", "const resposta = await fetch(url);", "return await resposta.json();", "} catch (erro) {", "console.error(erro);", "} }"], hint: "Aguarde fetch dentro de try e trate erros no catch.", distractors: ["await catch(fetch(url))", "throw resposta.json()"] },
    { title: "Requisições paralelas", prompt: "Aguardar duas requisições ao mesmo tempo", tokens: ["const resultados =", "await Promise.all([", "buscarUsuarios(),", "buscarPedidos()", "]);"], hint: "Promise.all recebe uma lista de promessas e resolve quando todas terminam.", distractors: ["Promise.raceAll(", "await Promise.each("] },
    { title: "Acesso seguro a propriedades", prompt: "Ler cidade opcional de usuario.endereco", tokens: ["const cidade =", "usuario.endereco?.cidade;"], hint: "O operador ?. interrompe o acesso se endereco for null ou undefined.", distractors: ["usuario.endereco!.cidade", "usuario.endereco::cidade"] },
    { title: "Valores alternativos", prompt: "Usar 10 quando configuracao.limite for null ou undefined", tokens: ["const limite =", "configuracao.limite ?? 10;"], hint: "Use ?? para substituir apenas null ou undefined.", distractors: ["configuracao.limite || 10", "configuracao.limite && 10"] },
    { title: "Desafio final: cancelando uma busca", prompt: "Criar controller e passar seu signal ao fetch", tokens: ["const controller = new AbortController();", "fetch(url, { signal: controller.signal });"], hint: "AbortController.signal pode ser enviado nas opções do fetch.", distractors: ["new FetchController()", "fetch(url, controller)"] },
  ],
  java: [
    { title: "Métodos genéricos", prompt: "Criar método que recebe e devolve qualquer tipo T", tokens: ["public static <T> T primeiro(", "List<T> itens) {", "return itens.get(0);", "}"], hint: "Declare <T> antes do tipo de retorno e use T na lista.", distractors: ["public static any primeiro(", "List<Object> -> T"] },
    { title: "Filtrando com Streams", prompt: "Selecionar números pares e coletar em uma lista", tokens: ["List<Integer> pares = numeros.stream()", ".filter(n -> n % 2 == 0)", ".toList();"], hint: "Use filter com resto zero e finalize com toList().", distractors: [".map(n -> n / 2)", ".collectToArray()"] },
    { title: "Ordenação personalizada", prompt: "Ordenar nomes sem diferenciar maiúsculas", tokens: ["nomes.sort(", "String.CASE_INSENSITIVE_ORDER", ");"], hint: "String.CASE_INSENSITIVE_ORDER fornece esse comparador.", distractors: ["Collections.reverse(nomes)", "String.ASCENDING"] },
    { title: "Tratando exceções", prompt: "Capturar IOException ao ler um arquivo", tokens: ["try {", "lerArquivo();", "} catch (IOException erro) {", "System.out.println(erro.getMessage());", "}"], hint: "Declare o tipo IOException no bloco catch.", distractors: ["except IOException:", "catch (String erro)"] },
    { title: "Desafio final: recurso automático", prompt: "Abrir recurso AutoCloseable com try-with-resources", tokens: ["try (var recurso = abrirRecurso()) {", "recurso.executar();", "}"], hint: "Declare o recurso entre parênteses no try para fechá-lo automaticamente.", distractors: ["using recurso =", "finally recurso.close();"] },
  ],
  csharp: [
    { title: "Operações assíncronas", prompt: "Criar método assíncrono que devolve Task<string>", tokens: ["async Task<string> BuscarAsync() {", "return await carregarTextoAsync();", "}"], hint: "Combine async no método e await na operação assíncrona.", distractors: ["async string Buscar()", "await Task<string>"] },
    { title: "Projeção com LINQ", prompt: "Selecionar o nome de cada usuario", tokens: ["var nomes = usuarios", ".Select(usuario => usuario.Nome)", ".ToList();"], hint: "Select transforma cada usuário no valor Nome.", distractors: [".Where(usuario => usuario.Nome)", ".Map(usuario.Nome)"] },
    { title: "Método genérico", prompt: "Criar método que devolve o primeiro item de uma lista T", tokens: ["T Primeiro<T>(List<T> itens) {", "return itens[0];", "}"], hint: "Declare T como tipo genérico e use-o no retorno e na lista.", distractors: ["object Primeiro(List<object>)", "List<T> Primeiro<T>"] },
    { title: "Tratamento com descarte", prompt: "Usar StreamReader com descarte automático", tokens: ["using var leitor = new StreamReader(caminho);", "var texto = leitor.ReadToEnd();"], hint: "using garante o descarte do recurso ao fim do escopo.", distractors: ["var leitor = StreamReader.open()", "delete leitor;"] },
    { title: "Desafio final: filtro e ordenação", prompt: "Selecionar usuarios ativos e ordenar por nome", tokens: ["var ativos = usuarios", ".Where(usuario => usuario.Ativo)", ".OrderBy(usuario => usuario.Nome)", ".ToList();"], hint: "Filtre primeiro com Where e depois ordene com OrderBy.", distractors: [".GroupBy(usuario => usuario.Nome)", ".Reverse()"] },
  ],
  cpp: [
    { title: "Ponteiro com propriedade automática", prompt: "Criar unique_ptr de inteiro com valor 42", tokens: ["auto valor = std::make_unique<int>(", "42", ");"], hint: "make_unique cria o objeto e transfere sua propriedade ao ponteiro.", distractors: ["new int[42]", "std::shared_ptr<int>(42)"] },
    { title: "Percorrendo uma coleção", prompt: "Somar cada numero de valores usando range-for", tokens: ["for (int numero : valores) {", "soma += numero;", "}"], hint: "Range-for percorre diretamente cada item da coleção.", distractors: ["foreach numero in valores", "for (numero = 0; numero < valores.size();)"] },
    { title: "Ordenando com lambda", prompt: "Ordenar valores do maior para o menor", tokens: ["std::sort(valores.begin(), valores.end(),", "[](int a, int b) { return a > b; }", ");"], hint: "A lambda retorna true quando a deve vir antes de b.", distractors: ["std::reverse_sort(", "[](int a, int b) { return a < b; }"] },
    { title: "Valores opcionais", prompt: "Criar optional de inteiro contendo 7", tokens: ["std::optional<int> resultado =", "7;"], hint: "std::optional representa um valor que pode estar ausente.", distractors: ["std::nullable<int>", "int? resultado = null;"] },
    { title: "Desafio final: função genérica", prompt: "Criar template que devolve o maior entre dois valores", tokens: ["template <typename T>", "T maior(T a, T b) {", "return a > b ? a : b;", "}"], hint: "Declare typename T e retorne o valor escolhido pelo operador ternário.", distractors: ["generic T maior(T a)", "return a < b ? a : b;"] },
  ],
  node: [
    { title: "Arquivos assíncronos", prompt: "Ler config.json em UTF-8 usando fs/promises", tokens: ["const fs = require('node:fs/promises');", "const texto = await fs.readFile('config.json', 'utf8');"], hint: "fs/promises oferece readFile assíncrono que pode ser aguardado com await.", distractors: ["fs.readSync()", "require('node:fs').writeFileSync()"] },
    { title: "Configuração por ambiente", prompt: "Usar PORT ou 3000 como padrão", tokens: ["const porta =", "process.env.PORT || 3000;"], hint: "Variáveis de ambiente ficam em process.env.", distractors: ["process.PORT ?? 0", "env.get('PORT')"] },
    { title: "Middleware", prompt: "Registrar middleware que chama next", tokens: ["app.use((req, res, next) => {", "console.log(req.method);", "next();", "});"], hint: "Middleware deve chamar next() para continuar a cadeia.", distractors: ["app.onRequest(", "return next"] },
    { title: "Parâmetros de rota", prompt: 'Ler o id da rota GET "/usuarios/:id"', tokens: ['app.get("/usuarios/:id",', "(req, res) => {", "res.json({ id: req.params.id });", "});"], hint: "Parâmetros nomeados de rota ficam disponíveis em req.params.", distractors: ["req.query.id", "app.routeParam("] },
    { title: "Tratando erros assíncronos", prompt: "Passar erro de uma operação assíncrona ao middleware", tokens: ["try {", "const dados = await carregarDados();", "res.json(dados);", "} catch (erro) {", "next(erro);", "}"], hint: "Encaminhe o erro para next(erro) em vez de escondê-lo.", distractors: ["catch { res.json([]); }", "throw res;"] },
    { title: "Executando tarefas em paralelo", prompt: "Aguardar leitura de perfil e pedidos em paralelo", tokens: ["const [perfil, pedidos] = await Promise.all([", "buscarPerfil(id),", "buscarPedidos(id)", "]);"], hint: "Promise.all recebe as duas promessas e devolve os resultados na mesma ordem.", distractors: ["Promise.join(", "await buscarPerfil(id); await pedidos"] },
    { title: "Transmitindo arquivos", prompt: "Ligar um fluxo de leitura ao de resposta", tokens: ["const arquivo = fs.createReadStream(caminho);", "arquivo.pipe(res);"], hint: "pipe envia os dados do fluxo de leitura para a resposta.", distractors: ["arquivo.copyTo(res)", "res.read(arquivo)"] },
    { title: "Eventos do servidor", prompt: 'Escutar o evento "close" do servidor', tokens: ['servidor.on("close",', "() => {", 'console.log("Servidor encerrado");', "});"], hint: "Use .on com o nome do evento e uma função de callback.", distractors: ['servidor.emit("close")', "addEventListener('server')"] },
    { title: "Encerramento controlado", prompt: "Fechar servidor ao receber SIGTERM", tokens: ['process.on("SIGTERM",', "() => {", "servidor.close();", "});"], hint: "Ouça SIGTERM e chame close para parar de aceitar conexões.", distractors: ['process.exit("SIGTERM")', "servidor.destroyAll()"] },
    { title: "Desafio final: resposta com status", prompt: 'Responder 404 em uma rota inexistente', tokens: ["app.use((req, res) => {", 'res.status(404).json({ erro: "Não encontrado" });', "});"], hint: "O middleware final pode responder com status 404 para rotas não encontradas.", distractors: ["res.status(200).send(req)", "app.get('*', next())"] },
  ],
  typescript: [
    { title: "Tipos de união", prompt: "Permitir que identificador seja string ou number", tokens: ["let identificador:", "string | number;"], hint: "A barra vertical combina alternativas em um tipo de união.", distractors: ["string & number", "string / number"] },
    { title: "Função genérica", prompt: "Criar identidade que recebe e devolve o mesmo tipo T", tokens: ["function identidade<T>(valor: T): T {", "return valor;", "}"], hint: "Reutilize o parâmetro genérico T no argumento e no retorno.", distractors: ["function identidade(any): void", "function<T> identidade: T"] },
    { title: "Propriedade opcional", prompt: "Declarar email opcional como string", tokens: ["interface Usuario {", "email?: string;", "}"], hint: "O sinal ? depois do nome marca a propriedade como opcional.", distractors: ["email!: null;", "optional email string"] },
    { title: "Narrowing de tipos", prompt: "Verificar se valor é string antes de acessar length", tokens: ["if (typeof valor === 'string') {", "console.log(valor.length);", "}"], hint: "typeof permite restringir o tipo dentro do bloco condicional.", distractors: ["if (valor.typeof)", "valor.length as string"] },
    { title: "Promessas tipadas", prompt: "Declarar função assíncrona que devolve Promise<Usuario>", tokens: ["async function carregarUsuario(): Promise<Usuario> {", "return usuario;", "}"], hint: "Funções async retornam Promise do tipo declarado.", distractors: ["async function carregar(): Usuario", "Promise.async<Usuario>"] },
    { title: "Chaves de um tipo", prompt: "Criar tipo Campo como as chaves de Usuario", tokens: ["type Campo =", "keyof Usuario;"], hint: "keyof produz a união das chaves de um tipo.", distractors: ["typeof Usuario.keys", "keysOf<Usuario>"] },
    { title: "Interface genérica", prompt: "Definir Resultado<T> com valor do tipo T", tokens: ["interface Resultado<T> {", "valor: T;", "sucesso: boolean;", "}"], hint: "Declare o parâmetro genérico na interface e use-o no campo valor.", distractors: ["interface Resultado { valor: any }", "type Resultado = T[]"] },
    { title: "União discriminada", prompt: "Definir resultado de sucesso ou erro pelo campo tipo", tokens: ["type Resultado =", "{ tipo: 'sucesso'; valor: string }", "| { tipo: 'erro'; mensagem: string };"], hint: "Cada alternativa possui um literal distinto no campo tipo.", distractors: ["type Resultado = string & Error", "interface Resultado { tipo: boolean }"] },
    { title: "Tipos utilitários", prompt: "Criar UsuarioParcial tornando as propriedades de Usuario opcionais", tokens: ["type UsuarioParcial =", "Partial<Usuario>;"], hint: "Partial<T> transforma todas as propriedades de T em opcionais.", distractors: ["Required<Usuario>", "Optional.all<Usuario>"] },
    { title: "Desafio final: retorno derivado", prompt: "Obter o tipo de retorno da função carregar", tokens: ["type Resposta =", "Awaited<ReturnType<typeof carregar>>;"], hint: "ReturnType extrai o retorno; Awaited remove a camada Promise.", distractors: ["typeof carregar.result", "Promise<ReturnType>"] },
  ],
  php: [
    { title: "Comparação estrita", prompt: "Verificar se status é exatamente a string ativo", tokens: ['if ($status === "ativo") {', "ativarConta();", "}"], hint: "=== compara valor e tipo ao mesmo tempo.", distractors: ['if ($status = "ativo")', "if ($status <> true)"] },
    { title: "Valor padrão nulo", prompt: "Usar visitante quando nome estiver ausente ou nulo", tokens: ['$nome = $dados["nome"] ?? "visitante";'], hint: "O operador ?? fornece um fallback para valores ausentes ou nulos.", distractors: ['$nome = isset("nome")', '$nome = $dados["nome"] || "visitante"'] },
    { title: "Tipos em funções", prompt: "Função dobro recebe inteiro e devolve inteiro", tokens: ["function dobro(int $valor): int {", "return $valor * 2;", "}"], hint: "Declare o tipo do parâmetro e o tipo após os dois-pontos.", distractors: ["def dobro(number):", "function int dobro($valor)"] },
    { title: "Transformando arrays", prompt: "Criar lista de nomes em maiúsculas usando array_map", tokens: ["$nomesMaiusculos = array_map(", "fn($nome) => strtoupper($nome),", "$nomes", ");"], hint: "array_map aplica a função a cada elemento e retorna um novo array.", distractors: ["array_filter($nomes, strtoupper)", "map($nomes)"] },
    { title: "Acesso nulo seguro", prompt: "Ler a cidade opcional do endereço do usuario", tokens: ["$cidade = $usuario->endereco?->cidade;"], hint: "O operador ?-> interrompe o encadeamento se o objeto for nulo.", distractors: ["$usuario->endereco??cidade", "$usuario?.endereco.cidade"] },
    { title: "Exceções", prompt: "Lançar InvalidArgumentException quando idade for negativa", tokens: ["if ($idade < 0) {", 'throw new InvalidArgumentException("Idade inválida");', "}"], hint: "Use throw new com uma exceção adequada para entrada inválida.", distractors: ["raise InvalidArgumentException", "return new Error()"] },
    { title: "Consulta preparada com PDO", prompt: "Preparar busca de usuário por id com placeholder nomeado", tokens: ['$stmt = $pdo->prepare("SELECT * FROM usuarios WHERE id = :id");', '$stmt->execute([":id" => $id]);'], hint: "Passe o valor por parâmetro em vez de concatená-lo na consulta SQL.", distractors: ['$pdo->query("...".$id)', "prepare($id)"] },
    { title: "Interfaces", prompt: "Declarar classe Relatorio implementando Exportavel", tokens: ["class Relatorio implements Exportavel {", "public function exportar(): string {", 'return "ok";', "}", "}"], hint: "implements declara que a classe fornece os métodos da interface.", distractors: ["extends Exportavel", "class Relatorio uses interface"] },
    { title: "Geradores", prompt: "Criar gerador de números de 1 até limite", tokens: ["function numeros(int $limite): Generator {", "for ($i = 1; $i <= $limite; $i++) {", "yield $i;", "}", "}"], hint: "yield devolve um valor por vez sem montar a lista inteira.", distractors: ["return each($i)", "yield from $limite"] },
    { title: "Desafio final: match", prompt: 'Retornar "adulto" para idade 18 ou mais e "menor" caso contrário', tokens: ['$grupo = match (true) {', "$idade >= 18 =>", '"adulto",', "default =>", '"menor",', "};"], hint: "match(true) avalia condições e exige um caso default.", distractors: ["switch =>", "else => null"] },
  ],
  bash: [
    { title: "Funções reutilizáveis", prompt: "Criar função saudacao que exibe uma mensagem", tokens: ["saudacao() {", 'echo "Olá, $1"', "}"], hint: "Declare o bloco com nome() e use $1 para o primeiro argumento.", distractors: ["function saudacao =>", "return echo"] },
    { title: "Argumentos de script", prompt: "Guardar o primeiro argumento em arquivo", tokens: ["arquivo=\"$1\""], hint: "Argumentos posicionais são acessados com $1, $2 e assim por diante.", distractors: ['arquivo="$0"', "getarg arquivo"] },
    { title: "Substituição de comando", prompt: "Guardar o diretório atual em pasta", tokens: ["pasta=$(pwd)"], hint: "A sintaxe $(comando) captura a saída de um comando.", distractors: ["pasta={pwd}", "pasta=exec pwd"] },
    { title: "Execução estrita", prompt: "Ativar erro imediato, variáveis definidas e falhas em pipelines", tokens: ["set -euo pipefail"], hint: "-e, -u e pipefail ajudam scripts a falhar explicitamente.", distractors: ["set +e +u", "set --safe"] },
    { title: "Lendo arquivos com segurança", prompt: "Ler linhas sem interpretar barras invertidas", tokens: ['while IFS= read -r linha; do', 'echo "$linha"', "done < dados.txt"], hint: "Use IFS= e read -r para preservar espaços e barras invertidas.", distractors: ["for linha in $(cat dados.txt)", "read -e $linha"] },
    { title: "Selecionando opções", prompt: "Usar case para aceitar start e stop", tokens: ["case \"$acao\" in", "start) iniciar ;;", "stop) parar ;;", "esac"], hint: "Cada opção em case termina com ;; e o bloco fecha com esac.", distractors: ["switch $acao", "if case start:"] },
    { title: "Limpeza ao sair", prompt: "Executar limpar ao receber EXIT", tokens: ['trap limpar EXIT'], hint: "trap associa uma função ou comando a um sinal ou evento do shell.", distractors: ["catch EXIT limpar", "onexit limpar"] },
    { title: "Checando resultado de busca", prompt: "Testar se grep encontrou a palavra erro no log", tokens: ['if grep -q "erro" app.log; then', 'echo "Encontrado"', "fi"], hint: "grep -q retorna código zero quando encontra uma correspondência.", distractors: ["if grep app.log", "find -text erro"] },
    { title: "Processando caminhos", prompt: "Buscar arquivos .log em logs sem descer em symlinks", tokens: ['find logs -type f -name "*.log" -print'], hint: "find combina diretório inicial, tipo e padrão de nome.", distractors: ['ls logs/*.log -R', "grep -r '*.log' logs"] },
    { title: "Desafio final: pipeline confiável", prompt: "Falhar se houver erro e contar linhas de arquivos .txt", tokens: ["set -o pipefail;", 'find dados -type f -name "*.txt" -print0 |', "xargs -0 cat |", "wc -l"], hint: "Use saída delimitada por NUL para lidar com nomes de arquivo com espaços.", distractors: ["find dados | cat", "wc -c"] },
  ],
  sql: [
    { title: "Relacionando tabelas", prompt: "Juntar pedidos aos clientes pelo id do cliente", tokens: ["SELECT clientes.nome, pedidos.id", "FROM pedidos", "JOIN clientes ON pedidos.cliente_id = clientes.id;"], hint: "JOIN relaciona as tabelas usando as chaves correspondentes.", distractors: ["UNION clientes WHERE id", "CROSS DELETE pedidos"] },
    { title: "Agregando grupos", prompt: "Contar pedidos de cada cliente", tokens: ["SELECT cliente_id, COUNT(*)", "FROM pedidos", "GROUP BY cliente_id;"], hint: "GROUP BY cria grupos para a função de agregação COUNT.", distractors: ["ORDER BY COUNT()", "COUNT GROUP cliente_id"] },
    { title: "Filtrando agregações", prompt: "Mostrar clientes com mais de dois pedidos", tokens: ["SELECT cliente_id, COUNT(*)", "FROM pedidos", "GROUP BY cliente_id", "HAVING COUNT(*) > 2;"], hint: "HAVING filtra grupos depois que GROUP BY os forma.", distractors: ["WHERE COUNT(*) > 2", "FILTER GROUP 2"] },
    { title: "Consulta aninhada", prompt: "Encontrar produtos com preço acima da média", tokens: ["SELECT nome FROM produtos", "WHERE preco >", "(SELECT AVG(preco) FROM produtos);"], hint: "A subconsulta calcula a média usada pela consulta externa.", distractors: ["WHERE AVG(preco)", "SELECT preco > AVG"] },
    { title: "Transações", prompt: "Iniciar transação, salvar alteração e confirmar", tokens: ["BEGIN;", 'UPDATE contas SET saldo = saldo - 10 WHERE id = 1;', "COMMIT;"], hint: "COMMIT confirma as alterações da transação.", distractors: ["START DELETE;", "END ROLLBACK;"] },
    { title: "Integridade referencial", prompt: "Criar pedidos com cliente_id referenciando clientes", tokens: ["CREATE TABLE pedidos (", "cliente_id INTEGER,", "FOREIGN KEY (cliente_id) REFERENCES clientes(id)", ");"], hint: "A chave estrangeira garante que o cliente relacionado exista.", distractors: ["REFERENCES pedidos(clientes)", "PRIMARY KEY clientes.id"] },
    { title: "Índices para busca", prompt: "Criar índice para consultas pelo email", tokens: ["CREATE INDEX idx_usuarios_email", "ON usuarios(email);"], hint: "Um índice pode acelerar buscas pela coluna indicada.", distractors: ["CREATE CACHE email", "ADD KEY usuarios = email"] },
    { title: "Consultas nomeadas", prompt: "Usar CTE ativos para selecionar usuários ativos", tokens: ["WITH ativos AS (", "SELECT id, nome FROM usuarios WHERE ativo = 1", ")", "SELECT nome FROM ativos;"], hint: "WITH nome AS (...) define uma consulta reutilizável no comando.", distractors: ["CREATE TEMP ativos", "WITH SELECT ativos"] },
    { title: "Funções de janela", prompt: "Numerar pedidos de cada cliente por data", tokens: ["SELECT cliente_id, data,",
      "ROW_NUMBER() OVER (PARTITION BY cliente_id ORDER BY data)",
      "FROM pedidos;"], hint: "PARTITION BY reinicia a numeração para cada cliente.", distractors: ["GROUP_NUMBER BY cliente_id", "ROW_NUMBER GROUP"] },
    { title: "Desafio final: plano de consulta", prompt: "Inspecionar como o SQLite executa uma busca por id", tokens: ["EXPLAIN QUERY PLAN", "SELECT * FROM usuarios WHERE id = 1;"], hint: "EXPLAIN QUERY PLAN mostra a estratégia escolhida pelo SQLite.", distractors: ["SHOW EXECUTION", "ANALYZE DELETE"] },
  ],
  frontend: [
    { title: "Formulário rotulado", prompt: "Conectar label Nome a input com id nome", tokens: ['<label for="nome">Nome</label>', '<input id="nome" name="nome" required>'], hint: "O valor de for deve corresponder ao id do campo.", distractors: ["<label id=\"nome\">", "input type=\"label\""] },
    { title: "Grade fluida", prompt: "Criar colunas que se ajustam com mínimo de 240px", tokens: [".cards {", "display: grid;", "grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));", "}"], hint: "auto-fit e minmax ajustam o número de colunas ao espaço.", distractors: ["display: table-cell;", "grid-template-columns: 240px;"] },
    { title: "Mensagens acessíveis", prompt: "Criar região que anuncia atualizações sem interromper", tokens: ['<div role="status" aria-live="polite">', "Salvo", "</div>"], hint: "role=status com aria-live=polite anuncia mudanças de forma não intrusiva.", distractors: ['aria-live="off"', 'role="presentation"'] },
    { title: "Delegação de eventos", prompt: "Escutar clique uma vez no contêiner de uma lista", tokens: ['lista.addEventListener("click",', "(event) => {", 'if (event.target.closest("[data-item]")) abrirItem(event);', "});"], hint: "Delegue o evento ao contêiner e identifique o item com closest.", distractors: ["item.onclick = event;", "event.listen(lista)"] },
    { title: "Navegação por teclado", prompt: "Executar ação ao pressionar Enter no elemento", tokens: ['elemento.addEventListener("keydown",', "(event) => {", 'if (event.key === "Enter") executar();', "});"], hint: "Verifique event.key dentro do evento keydown.", distractors: ['event.type === "click"', "onkeypress = Enter"] },
    { title: "Estado de carregamento", prompt: "Mostrar erro ao falhar a busca e sempre encerrar carregamento", tokens: ["try {", "const resposta = await fetch(url);", "if (!resposta.ok) throw new Error();", "} catch (erro) {", "mostrarErro();", "} finally {", "mostrarCarregamento(false);", "}"], hint: "finally executa tanto em sucesso quanto em erro.", distractors: ["catch finally", "if (resposta.ok) mostrarErro()"] },
    { title: "Tokens de design", prompt: "Definir cor principal e reutilizar em um botão", tokens: [":root {", "--cor-principal: #67508e;", "}", ".botao {", "background: var(--cor-principal);", "}"], hint: "Declare a custom property em :root e consuma com var().", distractors: ["$cor-principal:", "background: root(--cor)"] },
    { title: "Foco visível", prompt: "Aplicar contorno de foco visível em links", tokens: ["a:focus-visible {", "outline: 3px solid currentColor;", "outline-offset: 3px;", "}"], hint: "Não remova o foco sem substituí-lo por uma indicação visível.", distractors: ["a:focus { outline: none; }", "a:hover-only {"] },
    { title: "Carregamento de módulo", prompt: "Importar função formatar de utils.js", tokens: ['import { formatar } from "./utils.js";'], hint: "A sintaxe de módulos usa import e o caminho relativo do arquivo.", distractors: ['require("./utils.js").formatar()', "include formatar from utils"] },
    { title: "Desafio final: submit assíncrono", prompt: "Impedir envio padrão do formulário e chamar salvar", tokens: ['formulario.addEventListener("submit",', "async (event) => {", "event.preventDefault();", "await salvar(new FormData(formulario));", "});"], hint: "Trate submit, cancele o comportamento padrão e aguarde o envio dos dados.", distractors: ["formulario.onClick(salvar)", "await event.submit()"] },
  ],
  backend: [
    { title: "Paginação de resultados", prompt: "Limitar consulta a 20 itens após deslocamento offset", tokens: ["const limite = 20;", "const pagina = Math.max(1, Number(req.query.pagina) || 1);", "const offset = (pagina - 1) * limite;"], hint: "Valide a página e calcule o deslocamento usando limite fixo.", distractors: ["offset = pagina + limite", "Number(req.body)"] },
    { title: "Middleware de autenticação", prompt: "Negar acesso sem usuarioId e seguir quando autenticado", tokens: ["function exigirUsuario(req, res, next) {", "if (!req.usuarioId) return res.sendStatus(401);", "next();", "}"], hint: "Interrompa com 401 quando não houver usuário; caso contrário chame next().", distractors: ["res.sendStatus(200)", "next(false)"] },
    { title: "Idempotência", prompt: "Retornar resultado salvo quando a chave já foi processada", tokens: ["const anterior = await buscarPorChave(chave);", "if (anterior) return res.json(anterior);"], hint: "Verifique a chave de idempotência antes de executar a operação novamente.", distractors: ["repetirSempre()", "if (!anterior) return res.json(anterior)"] },
    { title: "Validação de parâmetros", prompt: "Responder 400 quando pagina não for um inteiro positivo", tokens: ["const pagina = Number(req.query.pagina);", "if (!Number.isInteger(pagina) || pagina < 1) {", "return res.status(400).json({ erro: 'Página inválida' });", "}"], hint: "Valide tipo e limite antes de usar um parâmetro em consultas.", distractors: ["pagina = req.query.pagina || -1", "res.status(200)"] },
    { title: "Erros centralizados", prompt: "Passar erro inesperado ao middleware Express", tokens: ["app.get('/dados', async (req, res, next) => {", "try {", "res.json(await carregarDados());", "} catch (erro) {", "next(erro);", "}", "});"], hint: "Encaminhe falhas com next(erro) para tratamento centralizado.", distractors: ["catch (erro) { res.json([]); }", "next() antes da resposta"] },
    { title: "Logs sem dados sensíveis", prompt: "Registrar identificador da requisição e status sem registrar senha", tokens: ['logger.info({ requestId, status: res.statusCode }, "requisição concluída");'], hint: "Registre metadados úteis, mas exclua senhas e tokens.", distractors: ["logger.info(req.body)", "console.log(req.headers.authorization)"] },
    { title: "Cache de resposta", prompt: "Definir cache público por 60 segundos", tokens: ['res.set("Cache-Control", "public, max-age=60");'], hint: "Cache-Control define a política e max-age usa segundos.", distractors: ['Cache-Control: no-store forever', "res.cache(60)"] },
    { title: "Rota de atualização", prompt: "Atualizar usuário e responder 404 quando não existir", tokens: ["const usuario = await atualizarUsuario(req.params.id, req.body);", "if (!usuario) return res.sendStatus(404);", "res.json(usuario);"], hint: "Confirme o resultado da atualização antes de enviar o recurso.", distractors: ["if (usuario) return res.sendStatus(404)", "res.sendStatus(200) antes de atualizar"] },
    { title: "Métricas de serviço", prompt: "Medir duração e registrar depois de concluir operação", tokens: ["const inicio = Date.now();", "await processarPedido();", "const duracaoMs = Date.now() - inicio;", "metricas.registrar('pedido', duracaoMs);"], hint: "Subtraia o instante inicial do final para obter a duração.", distractors: ["Date.now() - inicio / 1000", "metricas.registrar(req.body)"] },
    { title: "Desafio final: versão da API", prompt: "Montar rota GET de saúde sob /api/v1", tokens: ['app.get("/api/v1/saude",', "(req, res) => {", "res.status(200).json({ status: 'ok' });", "});"], hint: "Mantenha a versão explícita no caminho e retorne um status estruturado.", distractors: ['app.get("/latest"', "res.sendStatus(500)"] },
  ],
  database: [
    { title: "Chave estrangeira", prompt: "Relacionar pedido a cliente existente", tokens: ["FOREIGN KEY (cliente_id)", "REFERENCES clientes(id)"], hint: "A referência deve apontar para uma chave da tabela relacionada.", distractors: ["REFERENCES pedidos(cliente_id)", "FOREIGN clientes"] },
    { title: "Restrição de unicidade", prompt: "Impedir e-mails duplicados e ausentes", tokens: ["email TEXT NOT NULL UNIQUE"], hint: "NOT NULL exige valor e UNIQUE evita duplicatas.", distractors: ["email TEXT NULL REPEAT", "email TEXT INDEX"] },
    { title: "Transação atômica", prompt: "Iniciar transação e confirmar transferência após as duas atualizações", tokens: ["BEGIN;", "UPDATE contas SET saldo = saldo - 50 WHERE id = 1;", "UPDATE contas SET saldo = saldo + 50 WHERE id = 2;", "COMMIT;"], hint: "Agrupe as duas alterações para que sejam confirmadas juntas.", distractors: ["COMMIT antes da segunda atualização", "BEGIN; DELETE FROM contas;"] },
    { title: "Junção de dados", prompt: "Listar nome do cliente e id do pedido relacionado", tokens: ["SELECT clientes.nome, pedidos.id", "FROM clientes", "INNER JOIN pedidos ON pedidos.cliente_id = clientes.id;"], hint: "Una as tabelas pela relação entre cliente_id e id.", distractors: ["CROSS JOIN sem condição", "JOIN clientes.id = pedidos.id"] },
    { title: "Índice composto", prompt: "Criar índice para busca por status e data", tokens: ["CREATE INDEX idx_pedidos_status_data", "ON pedidos(status, data);"], hint: "A ordem das colunas no índice composto deve refletir os filtros mais comuns.", distractors: ["CREATE TABLE idx(status, data)", "INDEX pedidos(status OR data)"] },
    { title: "Normalização", prompt: "Separar dados do cliente em tabela própria e referenciar por id", tokens: ["CREATE TABLE clientes (id INTEGER PRIMARY KEY, nome TEXT);", "CREATE TABLE pedidos (id INTEGER PRIMARY KEY, cliente_id INTEGER);"], hint: "Evite repetir os dados do cliente em cada pedido; armazene a relação por id.", distractors: ["Copiar nome do cliente em toda linha", "Guardar todos os pedidos em uma coluna texto"] },
    { title: "Agregação por mês", prompt: "Contar pedidos por mês agrupando a coluna mes", tokens: ["SELECT mes, COUNT(*)", "FROM pedidos", "GROUP BY mes;"], hint: "Agrupe pela dimensão desejada e aplique COUNT.", distractors: ["COUNT(mes) WHERE", "ORDER BY COUNT(*)"] },
    { title: "CTE para leitura", prompt: "Definir recentes e selecionar seus pedidos", tokens: ["WITH recentes AS (", "SELECT id, data FROM pedidos WHERE data >= '2026-01-01'", ")", "SELECT id FROM recentes;"], hint: "CTE deixa consultas em etapas mais fáceis de ler.", distractors: ["CREATE FUNCTION recentes", "WITH recentes = pedidos"] },
    { title: "Numeração por grupo", prompt: "Numerar pedidos dentro de cada cliente por data", tokens: ["ROW_NUMBER() OVER (", "PARTITION BY cliente_id ORDER BY data", ")"], hint: "A função de janela ordena dentro de cada grupo sem colapsar linhas.", distractors: ["GROUP BY cliente_id, data", "COUNT(*) OVER DELETE"] },
    { title: "Desafio final: plano e índice", prompt: "Inspecionar a consulta de pedidos pelo cliente", tokens: ["EXPLAIN QUERY PLAN", "SELECT id FROM pedidos WHERE cliente_id = 7;"], hint: "Compare o plano antes e depois de criar um índice adequado.", distractors: ["EXPLAIN DELETE pedidos", "ANALYZE TABLE DROP"] },
  ],
  ai: [
    { title: "Separando dados", prompt: "Separar dados em treino e teste antes de avaliar o modelo", tokens: ["X_treino, X_teste, y_treino, y_teste =", "train_test_split(X, y, test_size=0.2)"], hint: "O conjunto de teste deve ficar separado do treinamento.", distractors: ["fit(X_teste, y_teste)", "test_size=1.5"] },
    { title: "Medindo precisão", prompt: "Comparar rótulos reais e previsões com accuracy_score", tokens: ["acuracia =", "accuracy_score(y_teste, previsoes)"], hint: "Acurácia calcula a proporção de previsões corretas.", distractors: ["accuracy_score(previsoes, X)", "modelo.fit(y_teste)"] },
    { title: "Precisão e revocação", prompt: "Calcular precision e recall sobre rótulos de teste", tokens: ["precisao = precision_score(y_teste, previsoes)", "revocacao = recall_score(y_teste, previsoes)"], hint: "Precisão e revocação revelam aspectos diferentes dos erros do classificador.", distractors: ["precision_score(X_treino)", "recall = accuracy"] },
    { title: "Detectando sobreajuste", prompt: "Comparar desempenho em treino e teste", tokens: ["erro_treino = avaliar(modelo, X_treino, y_treino)", "erro_teste = avaliar(modelo, X_teste, y_teste)", "sobreajuste = erro_teste > erro_treino"], hint: "Uma diferença grande entre treino e teste pode indicar sobreajuste.", distractors: ["avaliar(modelo, X_teste) apenas", "sobreajuste = erro_treino == 0"] },
    { title: "Regularização", prompt: "Criar modelo com penalidade de regularização alpha", tokens: ["modelo = Ridge(", "alpha=1.0", ")"], hint: "A regularização penaliza coeficientes grandes para reduzir sobreajuste.", distractors: ["Ridge(alpha=-1)", "model.fit(alpha=1)"] },
    { title: "Representações vetoriais", prompt: "Transformar textos em vetores antes do treinamento", tokens: ["vetorizador = TfidfVectorizer()", "X = vetorizador.fit_transform(textos)"], hint: "Um vetorizador converte texto em uma representação numérica.", distractors: ["TfidfVectorizer().predict(textos)", "fit_transform(rotulos)"] },
    { title: "Busca com fontes", prompt: "Recuperar trechos relevantes e incluir fontes no contexto", tokens: ["trechos = buscar_documentos(pergunta)", "contexto = formatar_com_fontes(trechos)", "resposta = gerar_resposta(pergunta, contexto)"], hint: "Recupere evidências e preserve as fontes para conferir a resposta.", distractors: ["gerar_resposta(pergunta, [])", "remover_fontes(contexto)"] },
    { title: "Conjunto de avaliação", prompt: "Executar prompts de teste e registrar a saída para cada exemplo", tokens: ["resultados = [", "avaliar_prompt(prompt, exemplo)", "for exemplo in conjunto_teste", "]"], hint: "Use exemplos fixos para comparar mudanças de prompt de modo repetível.", distractors: ["avaliar_prompt(prompt) uma vez", "treinar(conjunto_teste)"] },
    { title: "Privacidade de dados", prompt: "Remover identificadores pessoais antes de enviar texto à IA", tokens: ["texto_seguro = remover_dados_pessoais(texto)", "resposta = modelo.gerar(texto_seguro)"], hint: "Minimize dados pessoais antes de compartilhar uma entrada com um serviço.", distractors: ["modelo.gerar(texto_com_senha)", "registrar(texto)"] },
    { title: "Desafio final: revisão com critérios", prompt: "Revisar uma resposta por precisão e fontes antes de publicar", tokens: ["precisa_de_revisao = not fontes_conferidas or not fatos_confirmados", "if precisa_de_revisao:", "solicitar_revisao_humana(resposta)"], hint: "Não publique automaticamente afirmações importantes sem verificar fontes e fatos.", distractors: ["publicar(resposta) sempre", "fontes_conferidas = True"] },
  ],
  git: [
    { title: "Criando uma branch", prompt: "Criar e mudar para a branch nova-trilha", tokens: ["git switch -c", "nova-trilha"], hint: "switch -c cria a branch e já muda para ela.", distractors: ["git merge nova-trilha", "git branch -d nova-trilha"] },
    { title: "Revisando diferenças", prompt: "Ver alterações ainda não preparadas", tokens: ["git diff"], hint: "git diff mostra diferenças do diretório de trabalho em relação à área de preparação.", distractors: ["git status --commit", "git push --diff"] },
    { title: "Integrando uma branch", prompt: "Mesclar a branch nova-trilha na branch atual", tokens: ["git merge", "nova-trilha"], hint: "Execute merge enquanto estiver na branch que receberá as alterações.", distractors: ["git rebase --onto main", "git branch -D"] },
    { title: "Atualizando do remoto", prompt: "Buscar e integrar atualizações da branch main em origin", tokens: ["git pull", "origin", "main"], hint: "git pull combina busca e integração do remoto indicado.", distractors: ["git push origin main", "git fetch --delete"] },
    { title: "Ignorando arquivos locais", prompt: "Ignorar ambiente virtual Python", tokens: ['echo ".venv/" >> .gitignore'], hint: "Registre padrões locais no .gitignore antes de adicioná-los ao repositório.", distractors: ['git add .venv/', "echo .git/ >> .gitignore"] },
    { title: "Resolvendo conflitos", prompt: "Depois de editar o conflito, preparar o arquivo resolvido", tokens: ["git add", "arquivo.py"], hint: "Após revisar o conteúdo final, marque o conflito como resolvido com git add.", distractors: ["git checkout -- arquivo.py", "git merge --abort sempre"] },
    { title: "Rebase interativo", prompt: "Revisar os últimos três commits", tokens: ["git rebase -i", "HEAD~3"], hint: "O modo interativo permite reorganizar ou combinar commits locais.", distractors: ["git reset --hard HEAD~3", "git push --force"] },
    { title: "Criando uma versão marcada", prompt: "Criar tag anotada v1.0 com mensagem", tokens: ["git tag -a v1.0 -m", '"versão 1.0"'], hint: "Tags anotadas guardam metadados e uma mensagem de versão.", distractors: ["git branch -m v1.0", "git commit -tag"] },
    { title: "Selecionando um commit", prompt: "Aplicar o commit abc123 na branch atual", tokens: ["git cherry-pick", "abc123"], hint: "cherry-pick aplica um commit específico sem mesclar toda a branch.", distractors: ["git reset abc123", "git clone abc123"] },
    { title: "Desafio final: sincronização segura", prompt: "Atualizar referências remotas e revisar commits antes de mesclar", tokens: ["git fetch origin", "git log --oneline HEAD..origin/main", "git merge origin/main"], hint: "Busque primeiro e inspecione o que chegará antes da integração.", distractors: ["git push --force origin main", "git clean -fd"] },
  ],
  games: [
    { title: "Colisão entre retângulos", prompt: "Detectar se dois retângulos se sobrepõem", tokens: ["const colidiu =", "a.x < b.x + b.largura &&", "a.x + a.largura > b.x &&", "a.y < b.y + b.altura &&", "a.y + a.altura > b.y;"], hint: "Verifique a sobreposição nos eixos x e y.", distractors: ["a.x === b.x", "Math.random() > 0.5"] },
    { title: "Movimento independente do FPS", prompt: "Mover objeto usando velocidade e deltaTime", tokens: ["objeto.x +=", "objeto.velocidade * deltaTime;"], hint: "deltaTime mantém a velocidade consistente entre taxas de quadros.", distractors: ["objeto.x = frame;", "objeto.velocidade / deltaTime"] },
    { title: "Estados do jogo", prompt: "Mudar para estado pausado quando o jogo está ativo", tokens: ['if (estado === "jogando") {', 'estado = "pausado";', "}"], hint: "Uma máquina de estados torna transições explícitas.", distractors: ['estado == "pausa"', "estado += 1"] },
    { title: "Intervalo entre disparos", prompt: "Permitir disparo quando cooldown chegar a zero", tokens: ["if (cooldown <= 0) {", "disparar();", "cooldown = intervaloDisparo;", "}"], hint: "Resete o cooldown ao disparar e reduza-o durante a atualização.", distractors: ["if (cooldown > 0) disparar()", "setTimeout(disparar, 0)"] },
    { title: "Criando inimigos", prompt: "Adicionar inimigo com posição aleatória à lista", tokens: ["inimigos.push({", "x: Math.random() * largura,", "y: 0", "});"], hint: "Gere x dentro da largura e adicione o objeto à coleção.", distractors: ["inimigos = largura", "Math.random(inimigos)"] },
    { title: "Gravidade e velocidade", prompt: "Atualizar velocidade vertical e posição com deltaTime", tokens: ["jogador.velocidadeY += gravidade * deltaTime;", "jogador.y += jogador.velocidadeY * deltaTime;"], hint: "Atualize primeiro a velocidade e depois a posição.", distractors: ["jogador.y = gravidade", "gravidade -= jogador.y"] },
    { title: "Pontuação por colisão", prompt: "Ao coletar moeda, somar pontos e removê-la", tokens: ["pontos += moeda.valor;", "moedas.splice(indice, 1);"], hint: "Atualize a pontuação e retire o item coletado da lista.", distractors: ["moedas.push(moeda)", "pontos = moeda"] },
    { title: "Controles de teclado", prompt: "Ao soltar a tecla ArrowLeft, liberar o movimento à esquerda", tokens: ['window.addEventListener("keyup", (event) => {', 'if (event.key === "ArrowLeft") esquerda = false;', "});"], hint: "O evento keyup indica que a tecla deixou de ser pressionada.", distractors: ['event.keydown("ArrowLeft")', "esquerda = true"] },
    { title: "Desenhando o quadro", prompt: "Limpar canvas, atualizar estado e desenhar antes do próximo quadro", tokens: ["function quadro(deltaTime) {", "limparCanvas();", "atualizar(deltaTime);", "desenhar();", "requestAnimationFrame(quadro);", "}"], hint: "Cada quadro deve limpar, atualizar, desenhar e agendar o próximo.", distractors: ["desenhar(); atualizar();", "setInterval(quadro, 1)"] },
    { title: "Desafio final: loop do jogo", prompt: "Calcular deltaTime e continuar o loop de animação", tokens: ["let anterior = 0;", "function loop(tempo) {", "const deltaTime = (tempo - anterior) / 1000;", "anterior = tempo;", "atualizar(deltaTime);", "desenhar();", "requestAnimationFrame(loop);", "}"], hint: "Converta milissegundos em segundos e atualize o instante anterior.", distractors: ["deltaTime = tempo * anterior", "requestAnimationFrame(anterior)"] },
  ],
};

const challengeDistractors = {
  html: ["<div>", "</span>"],
  css: ["display: block;", "position: absolute;"],
  python: ["else:", "print()"],
  javascript: ["var", "=="],
  java: ["public static", "System.out.println()"],
  csharp: ["var", "Console.WriteLine()"],
  cpp: ["std::cout", "return 0;"],
  node: ["console.log()", "process.exit()"],
  typescript: ["any", "void"],
  php: ["echo", "$_POST"],
  bash: ["sudo", "exit 1"],
  sql: ["LIMIT 10", "GROUP BY"],
  frontend: ["onclick", "outline: none;"],
  backend: ["res.send()", "res.sendStatus(200)"],
  database: ["VARCHAR(255)", "INDEX"],
  ai: ["modelo.fit()", "accuracy_score()"],
  git: ["git pull", "git reset"],
  games: ["setTimeout()", "Math.random()"],
};

const challengeLessons = Object.entries(advancedLessonContent).flatMap(([courseId, courseLessons]) => {
  const startingPhase = lessons.filter((lesson) => lesson.course === courseId).length;
  const course = courses.find((item) => item.id === courseId);
  return courseLessons.map((lesson, index) => {
    const number = startingPhase + index + 1;
    return {
      ...lesson,
      id: `${courseId}-${number}`,
      course: courseId,
      unit: Math.ceil(number / 5),
      number,
      duration: Math.min(10, 6 + Math.floor(index / 3)),
      xp: 120 + (number - 10) * 10,
      intro: `${course.name}: pratique esta técnica e use a dica se precisar.`,
      heading: `Desafio avançado em ${course.name}:`,
      distractors: [...challengeDistractors[courseId]],
    };
  });
});

lessons.push(...challengeLessons);

const bonusConcepts = {
  html: ["Estrutura semântica", "Atributos acessíveis", "Formulários validados", "Navegação clara", "Conteúdo responsivo"],
  css: ["Seletores organizados", "Flexbox", "CSS Grid", "Variáveis de tema", "Responsividade"],
  python: ["Entrada e saída", "Estruturas de dados", "Funções", "Tratamento de erros", "Arquivos"],
  javascript: ["Variáveis modernas", "Funções", "DOM", "Promises", "Módulos"],
  java: ["Classes", "Métodos", "Coleções", "Exceções", "Streams"],
  csharp: ["Tipos", "LINQ", "Classes", "Exceções", "Programação assíncrona"],
  cpp: ["Tipos", "Vetores", "Ponteiros", "Referências", "Templates"],
  node: ["Módulos", "Servidor HTTP", "Rotas", "Middleware", "Assincronismo"],
  typescript: ["Tipos", "Interfaces", "Uniões", "Generics", "Utility types"],
  php: ["Variáveis", "Funções", "Arrays", "PDO", "Exceções"],
  bash: ["Comandos", "Variáveis", "Funções", "Testes", "Pipeline"],
  sql: ["SELECT", "JOIN", "Filtros", "Agregações", "Transações"],
  frontend: ["HTML", "CSS", "JavaScript", "Acessibilidade", "Responsividade"],
  backend: ["Rotas", "Validação", "Autenticação", "Banco de dados", "Erros HTTP"],
  database: ["Tabelas", "Chaves", "Relacionamentos", "Consultas", "Integridade"],
  ai: ["Dados", "Features", "Treinamento", "Predição", "Avaliação humana"],
  git: ["init", "status", "add", "commit", "push"],
  games: ["Loop", "Pontuação", "Colisão", "Movimento", "Game over"],
};

const bonusLessons = courses.flatMap((course) => {
  const concepts = bonusConcepts[course.id] || ["Planejamento", "Prática", "Revisão", "Teste", "Entrega"];
  const startingPhase = lessons.filter((lesson) => lesson.course === course.id).length;

  return concepts.map((concept, index) => ({
    id: `${course.id}-${startingPhase + index + 1}`,
    course: course.id,
    unit: Math.ceil((startingPhase + index + 1) / 5),
    number: startingPhase + index + 1,
    title: `Prática extra: ${concept}`,
    duration: 8,
    xp: 180 + index * 10,
    intro: `Revisão prática de ${concept} em ${course.name}. Combine os conceitos e consolide o aprendizado.`,
    heading: `Organize o conteúdo de ${course.name}:`,
    prompt: `Selecione os dois elementos essenciais de ${concept}`,
    tokens: [course.name, concept],
    distractors: ["Conteúdo aleatório", "Palavra sem relação"],
    hint: `A resposta combina ${course.name} com o conceito ${concept}.`,
  }));
});

lessons.push(...bonusLessons);
lessons.forEach((lesson) => {
  lesson.unit = Math.ceil(lesson.number / 5);
});

// Curva sinuosa estilo Mimo
const zigzagOffsets = [22, 34, 43, 32, 21, 33, 42, 31, 22, 34];

const storageKey = `mimo-learning-progress-v1:user-${document.body.dataset.userId}`;
const lastLessonStorageKey = `startdev-last-lesson-v1:user-${document.body.dataset.userId}`;
const profileAvatarStorageKey = "startdev-profile-avatar-v1";
const profilePhotoStorageKey = "startdev-profile-photo-v1";
const profileAvatarOptions = ["🤖", "🧑‍💻", "👾", "🚀", "🎮", "🛸"];
const maxProfilePhotoLength = 1000000;
const defaultProgress = { completed: [], minutes: 0, xp: 0, streak: 0, lastStudy: null, weekly: {}, reviews: {}, dailyChallenges: {} };
let progress = loadProgress();
let profileAvatar = loadProfileAvatar();
let profilePhoto = loadProfilePhoto();
let rankingOptIn = false;
let byteTipIndex = 0;
let activeLesson = null;
let activeCourseId = courses[0].id;
let activeFilterCourse = "all";
let activeLessonQuery = "";
let currentBank = [];
let placedTokenIds = [];
let lessonCheckState = "idle"; // "idle" | "correct" | "wrong"
let lessonHintShown = false;
let lessonQuizState = "none"; // "none" | "asked" | "answered"
let lessonQuizChoice = null;
let lessonDrawerTab = "";
let toastTimer;

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
    const normalized = normalizeProgress(saved, defaultProgress, lessons);
    const savedReviews = saved && typeof saved === "object" && !Array.isArray(saved)
      && saved.reviews && typeof saved.reviews === "object" && !Array.isArray(saved.reviews)
      ? saved.reviews
      : {};
    const needsReviewMigration = normalized.completed.some((lessonId) => {
      const review = savedReviews[lessonId];
      return !review || !Number.isSafeInteger(review.stage) || review.stage < 0
        || !Number.isSafeInteger(review.dueAt) || review.dueAt < 0;
    });
    if (saved && typeof saved === "object" && !Array.isArray(saved) && needsReviewMigration) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(normalized));
      } catch (error) {
        console.error("Não foi possível migrar os agendamentos de revisão.", error);
      }
    }
    return normalized;
  } catch (error) {
    console.error("Não foi possível carregar o progresso salvo.", error);
    return normalizeProgress(null, defaultProgress, lessons);
  }
}

function getDailyChallenge() {
  const today = dayKey(new Date());
  try {
    const saved = JSON.parse(localStorage.getItem(dailyChallengeStorageKey) || "null");
    const assignedLesson = saved && saved.date === today
      ? lessons.find((lesson) => lesson.id === saved.lessonId)
      : null;
    if (assignedLesson) return assignedLesson;
  } catch (error) {
    console.error("Não foi possível carregar o desafio diário.", error);
  }

  const unlockedLessons = lessons.filter(isLessonUnlocked);
  const availableLessons = unlockedLessons.filter((lesson) => !progress.completed.includes(lesson.id));
  const candidates = availableLessons.length ? availableLessons : unlockedLessons;
  if (!candidates.length) return null;

  const dayNumber = Math.floor(Date.UTC(
    new Date().getFullYear(),
    new Date().getMonth(),
    new Date().getDate(),
  ) / 86400000);
  const lesson = candidates[dayNumber % candidates.length];
  try {
    localStorage.setItem(dailyChallengeStorageKey, JSON.stringify({ date: today, lessonId: lesson.id }));
  } catch (error) {
    console.error("Não foi possível salvar o desafio diário.", error);
    showToast("O desafio diário não pôde ser salvo neste aparelho.");
  }
  return lesson;
}

function isDailyChallengeComplete() {
  const challenge = getDailyChallenge();
  return Boolean(challenge && progress.dailyChallenges[dayKey(new Date())] === challenge.id);
}

function renderDailyChallenge() {
  const title = document.getElementById("daily-challenge-title");
  const description = document.getElementById("daily-challenge-description");
  const courseLabel = document.getElementById("daily-challenge-course");
  const status = document.getElementById("daily-challenge-status");
  const button = document.getElementById("daily-challenge-button");
  if (!title || !description || !courseLabel || !status || !button) return;

  const challenge = getDailyChallenge();
  if (!challenge) {
    title.textContent = "Todas as lições estão concluídas";
    description.textContent = "Explore novas trilhas para receber outros desafios.";
    courseLabel.textContent = "";
    status.textContent = "";
    button.hidden = true;
    return;
  }

  const course = courses.find((item) => item.id === challenge.course);
  const completed = isDailyChallengeComplete();
  title.textContent = challenge.title;
  description.textContent = challenge.prompt;
  courseLabel.textContent = `${course ? course.name : "Programação"} · ${challenge.duration} min`;
  status.textContent = completed ? "Concluído · bônus de 25 XP recebido" : "Complete a lição para receber +25 XP";
  button.dataset.lesson = challenge.id;
  button.disabled = completed;
  button.innerHTML = completed ? "Desafio concluído <span>✓</span>" : "Começar desafio <span>↗</span>";
  button.hidden = false;
}

const dailyChallengeStorageKey = `startdev-daily-challenge-v1:user-${document.body.dataset.userId || "0"}`;

const byteTips = [
  "Aprender um pouquinho sempre é melhor do que muito de vez em quando.",
  "Quando algo não funcionar, leia a mensagem de erro: ela costuma apontar o próximo passo.",
  "Divida problemas grandes em etapas pequenas e teste uma ideia por vez.",
  "Praticar e revisar em dias diferentes ajuda a fixar o que você aprendeu.",
];

function setByteMessage(message) {
  const messageElement = document.getElementById("byte-message");
  if (messageElement) messageElement.textContent = message;
}

function renderRanking(payload) {
  const content = document.getElementById("ranking-content");
  const loginRequired = document.getElementById("ranking-login-required");
  const checkbox = document.getElementById("ranking-opt-in");
  const feedback = document.getElementById("ranking-feedback");
  const list = document.getElementById("ranking-list");
  if (!content || !loginRequired || !checkbox || !feedback || !list) return;

  const isGuest = document.body.dataset.userId === "0";
  content.hidden = isGuest;
  loginRequired.hidden = !isGuest;
  if (isGuest) return;

  rankingOptIn = payload.opt_in;
  checkbox.checked = rankingOptIn;
  list.innerHTML = payload.ranking.map((student) => `
    <li class="ranking-item">
      <span class="ranking-position">${student.rank}</span>
      <strong>${escapeHtml(student.name)}</strong>
      <span class="ranking-score">${student.xp} XP</span>
      <small>${student.lessons_completed} ${student.lessons_completed === 1 ? "lição" : "lições"}</small>
    </li>
  `).join("");
  feedback.textContent = payload.participants
    ? `${payload.participants} ${payload.participants === 1 ? "estudante participa" : "estudantes participam"}${payload.current_rank ? ` · Sua posição: ${payload.current_rank}º` : ""}`
    : "Ainda não há estudantes no ranking. Seja a primeira pessoa a participar!";
  if (!rankingOptIn && payload.participants) {
    feedback.textContent += " Ative sua participação para aparecer na lista.";
  }
}

async function loadRanking(syncProgress = false) {
  if (document.body.dataset.userId === "0") {
    const loginRequired = document.getElementById("ranking-login-required");
    if (loginRequired) loginRequired.hidden = false;
    return;
  }

  const feedback = document.getElementById("ranking-feedback");
  if (feedback) feedback.textContent = "Carregando ranking...";
  try {
    const response = await fetch("/api/gamification", { headers: { Accept: "application/json" }, cache: "no-store" });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Não foi possível carregar o ranking.");
    renderRanking(result);
    if (syncProgress && result.opt_in) await syncRankingProgress();
  } catch (error) {
    console.error("Falha ao carregar o ranking.", error);
    if (feedback) feedback.textContent = error.message || "Não foi possível carregar o ranking agora.";
  }
}

async function postRankingProgress(optIn) {
  const csrfToken = document.querySelector('meta[name="csrf-token"]')?.content || "";
  const response = await fetch("/api/gamification", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": csrfToken,
      Accept: "application/json",
    },
    body: JSON.stringify({
      opt_in: optIn,
      xp: progress.xp,
      lessons_completed: progress.completed.length,
      streak: currentStudyStreak(),
    }),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || "Não foi possível sincronizar o ranking.");
  return result;
}

async function syncRankingProgress() {
  if (!rankingOptIn || document.body.dataset.userId === "0") return;
  try {
    await postRankingProgress(true);
    await loadRanking();
  } catch (error) {
    console.error("Falha ao sincronizar o progresso do ranking.", error);
    const feedback = document.getElementById("ranking-feedback");
    if (feedback) feedback.textContent = error.message || "O progresso local foi salvo, mas o ranking não foi sincronizado.";
    showToast("Seu progresso foi salvo neste aparelho, mas não sincronizou com o ranking.");
  }
}

async function saveRankingPreference(optIn) {
  const checkbox = document.getElementById("ranking-opt-in");
  const feedback = document.getElementById("ranking-feedback");
  if (checkbox) checkbox.disabled = true;
  try {
    await postRankingProgress(optIn);
    rankingOptIn = optIn;
    showToast(optIn ? "Você entrou no ranking da comunidade." : "Você saiu do ranking da comunidade.");
    await loadRanking();
  } catch (error) {
    console.error("Falha ao atualizar sua participação no ranking.", error);
    if (checkbox) checkbox.checked = rankingOptIn;
    if (feedback) feedback.textContent = error.message || "Não foi possível atualizar sua participação.";
    showToast("Não foi possível atualizar sua participação no ranking.");
  } finally {
    if (checkbox) checkbox.disabled = false;
  }
}

function loadProfileAvatar() {
  try {
    const savedAvatar = localStorage.getItem(profileAvatarStorageKey);
    return profileAvatarOptions.includes(savedAvatar) ? savedAvatar : "";
  } catch (error) {
    console.error("Não foi possível carregar o avatar salvo.", error);
    return "";
  }
}

function loadProfilePhoto() {
  try {
    const savedPhoto = localStorage.getItem(profilePhotoStorageKey) || "";
    return savedPhoto.length <= maxProfilePhotoLength
      && /^data:image\/(?:jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(savedPhoto)
      ? savedPhoto
      : "";
  } catch (error) {
    console.error("Não foi possível carregar sua foto de perfil.", error);
    return "";
  }
}

function saveProfilePhoto(photo) {
  if (typeof photo !== "string" || photo.length > maxProfilePhotoLength
    || !/^data:image\/(?:jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(photo)) {
    showToast("Não foi possível preparar essa foto. Escolha outra imagem.");
    return false;
  }
  try {
    localStorage.setItem(profilePhotoStorageKey, photo);
  } catch (error) {
    console.error("Não foi possível salvar sua foto de perfil.", error);
    showToast("Não foi possível salvar a foto neste aparelho.");
    return false;
  }
  profilePhoto = photo;
  renderProfileAvatar();
  renderAvatarOptions();
  return true;
}

function saveProfileAvatar(avatar) {
  if (!profileAvatarOptions.includes(avatar)) return false;
  try {
    localStorage.setItem(profileAvatarStorageKey, avatar);
    localStorage.removeItem(profilePhotoStorageKey);
  } catch (error) {
    console.error("Não foi possível salvar o avatar.", error);
    showToast("Não foi possível salvar seu avatar neste aparelho.");
    return false;
  }
  profileAvatar = avatar;
  profilePhoto = "";
  renderProfileAvatar();
  renderAvatarOptions();
  return true;
}

function saveProgress() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(progress));
  } catch (error) {
    console.error("Não foi possível salvar o progresso.", error);
    showToast("Não foi possível salvar seu progresso neste aparelho.");
  }
}

function getCourseLessons(courseId) {
  return lessons
    .filter((lesson) => lesson.course === courseId)
    .sort((a, b) => a.number - b.number);
}

function getCourseProgress(courseId) {
  const courseLessons = getCourseLessons(courseId);
  const completed = courseLessons.filter((lesson) => progress.completed.includes(lesson.id)).length;
  return {
    completed,
    total: courseLessons.length,
    percent: courseLessons.length ? Math.round((completed / courseLessons.length) * 100) : 0,
  };
}

function getCourseLevel(courseId) {
  const levels = {
    html: "Iniciante",
    css: "Iniciante",
    python: "Iniciante",
    javascript: "Intermediário",
    java: "Intermediário",
    csharp: "Intermediário",
    cpp: "Avançado",
    node: "Intermediário",
    typescript: "Intermediário",
    php: "Intermediário",
    bash: "Iniciante",
    sql: "Iniciante",
    frontend: "Intermediário",
    backend: "Avançado",
    database: "Intermediário",
    ai: "Avançado",
    git: "Iniciante",
    games: "Intermediário",
  };
  return levels[courseId] || "Iniciante";
}

function getCourseIcon(courseId) {
  const iconNames = new Set([
    "html", "css", "javascript", "python", "java", "csharp", "cpp", "node",
    "typescript", "php", "bash", "sql", "frontend", "backend", "database",
    "ai", "git", "games",
  ]);
  if (!iconNames.has(courseId)) return "";
  return `<img src="/static/icons/languages/${courseId}.svg" alt="" loading="lazy" />`;
}

function getCourseXp(courseId) {
  return getCourseLessons(courseId).reduce((total, lesson) => total + lesson.xp, 0);
}

function currentStudyStreak(date = new Date()) {
  const yesterday = new Date(date);
  yesterday.setDate(yesterday.getDate() - 1);
  return getCurrentStreak(progress, dayKey(date), dayKey(yesterday));
}

function isLessonUnlocked(lesson) {
  if (lesson.number <= 1) return true;
  const previousLesson = lessons.find(
    (item) => item.course === lesson.course && item.number === lesson.number - 1
  );
  return previousLesson ? progress.completed.includes(previousLesson.id) : true;
}

function getCourseRank(completedCount, totalCount) {
  if (completedCount >= totalCount) return "Mestre 🏆";
  if (completedCount >= Math.ceil(totalCount * 0.8)) return "Avançado";
  if (completedCount >= Math.ceil(totalCount * 0.5)) return "Explorador";
  if (completedCount >= Math.ceil(totalCount * 0.3)) return "Aprendiz";
  if (completedCount >= 1) return "Em evolução";
  return "Iniciante";
}

function shuffleArray(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function renderCourseCards(container, expanded = false) {
  if (!container) return;
  container.innerHTML = courses.map((course, index) => {
    const stats = getCourseProgress(course.id);
    const level = getCourseLevel(course.id);
    const levelClass = level.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const availableXp = getCourseXp(course.id);
    const courseIcon = getCourseIcon(course.id);
    const step = `JORNADA ${String(index + 1).padStart(2, "0")}/${String(courses.length).padStart(2, "0")}`;
    const doneBadge = stats.completed >= stats.total ? "✓ Concluída" : `Fase ${Math.min(stats.completed + 1, stats.total)}/${stats.total}`;
    if (expanded) {
      return `<article class="all-track-card">
        <span class="course-order">${step} · ${doneBadge}</span>
        <div class="track-icon ${course.color}" aria-label="Ícone da trilha ${course.name}">${courseIcon}</div>
        <h2>${course.name}</h2><p>${course.description} · ${course.count} fases (Fácil → Chefão)</p>
        <div class="all-track-badges">
          <span class="course-level-badge ${levelClass}">${level}</span>
          <span class="course-lessons-pill">${stats.total} aulas</span>
          <span class="course-xp-pill">✦ ${availableXp} XP</span>
        </div>
        <div class="catalog-progress-box">
          <div class="catalog-progress-labels"><span>Progresso</span><strong>${stats.percent}%</strong></div>
          <div class="catalog-progress-track"><span style="width:${stats.percent}%"></span></div>
        </div>
        <button class="track-open" data-course="${course.id}" aria-label="Abrir jornada de ${course.name}"></button>
      </article>`;
    }
    return `<article class="track-card">
      <div class="track-card-top"><span class="track-icon ${course.color}" aria-label="Ícone da trilha ${course.name}">${courseIcon}</span><span class="track-level">${doneBadge}</span></div>
      <h3>${course.name}</h3><p>${course.description}</p>
      <div class="track-progress-row"><div class="track-progress"><span style="width:${stats.percent}%"></span></div><small>${stats.completed}/${course.count}</small></div>
      <button class="track-open" data-course="${course.id}" aria-label="Abrir jornada de ${course.name}"></button>
    </article>`;
  }).join("");
}

function renderCatalogCards(container) {
  if (!container) return;
  container.innerHTML = catalogCourses.map((course) => {
    const available = Boolean(course.courseId);
    const stats = course.courseId ? getCourseProgress(course.courseId) : { completed: 0, total: 0, percent: 0 };
    const level = getCourseLevel(course.courseId);
    const levelClass = level.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    const availableXp = course.courseId ? getCourseXp(course.courseId) : 0;
    const courseIcon = getCourseIcon(course.courseId);
    const action = available
      ? `<button class="catalog-action" type="button" data-course="${course.courseId}">Começar trilha <span aria-hidden="true">→</span></button>`
      : `<button class="catalog-action catalog-action-soon" type="button" disabled>Em breve</button>`;
    return `<article class="catalog-card">
      <div class="catalog-cover cover-${course.theme}" aria-hidden="true">
        <span class="catalog-cover-category">${course.category}</span>
        <strong>${course.cover}</strong>
        <span class="catalog-cover-mark">${courseIcon}</span>
      </div>
      <div class="catalog-card-content">
        <h3>${course.title}</h3>
        <p>${course.description}</p>
        ${available ? `
        <div class="catalog-meta-row">
          <span class="course-level-badge ${levelClass}">${level}</span>
          <span class="course-lessons-pill">${stats.total} aulas</span>
          <span class="course-xp-pill">✦ ${availableXp} XP</span>
        </div>
        <div class="catalog-progress-box">
          <div class="catalog-progress-labels"><span>Progresso</span><strong>${stats.percent}%</strong></div>
          <div class="catalog-progress-track"><span style="width:${stats.percent}%"></span></div>
        </div>` : ""}
        ${action}
      </div>
    </article>`;
  }).join("");
}

function renderJourney(courseId) {
  const container = document.getElementById("journey-view");
  const course = courses.find((item) => item.id === courseId);
  if (!container || !course) return;

  activeCourseId = courseId;
  const courseLessons = getCourseLessons(courseId);
  const stats = getCourseProgress(courseId);
  const rank = getCourseRank(stats.completed, stats.total);
  const currentPhase = courseLessons.find((l) => !progress.completed.includes(l.id));

  const unitNumbers = [...new Set(courseLessons.map((lesson) => lesson.unit))].sort((a, b) => a - b);
  const unitsHtml = unitNumbers.map((unitNum, unitIndex) => {
    const meta = unitMeta[unitNum] || { title: `Desafios do nível ${unitNum}` };
    const unitLessons = courseLessons.filter((l) => l.unit === unitNum);
    const unitDone = unitLessons.filter((l) => progress.completed.includes(l.id)).length;
    const unitPct = unitLessons.length ? Math.round((unitDone / unitLessons.length) * 100) : 0;
    const levelUnlocked = unitLessons.length > 0 && isLessonUnlocked(unitLessons[0]);

    const rowsHtml = unitLessons.map((lesson, idx) => {
      const done = progress.completed.includes(lesson.id);
      const unlocked = isLessonUnlocked(lesson);
      const isCurrent = unlocked && !done && currentPhase && currentPhase.id === lesson.id;
      const difficulty = getDifficulty(lesson.number, course.count);
      const stateClass = done ? "completed" : isCurrent ? "current" : "locked";
      const offset = zigzagOffsets[(lesson.number - 1) % zigzagOffsets.length];

      let nodeIcon = "▶";
      if (lesson.number === course.count) nodeIcon = "🏆";
      else if (lesson.number >= Math.ceil(course.count * 0.7)) nodeIcon = "⚡";
      if (done) nodeIcon = "✓";

      let connectorHtml = "";
      if (idx < unitLessons.length - 1) {
        const nextLesson = unitLessons[idx + 1];
        const nextOffset = zigzagOffsets[(nextLesson.number - 1) % zigzagOffsets.length];
        const connectorDone = done ? "done" : "";
        connectorHtml = `
          <svg class="mimo-connector ${connectorDone}" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true">
            <path d="M ${offset} 0 C ${offset} 15, ${nextOffset} 13, ${nextOffset} 28" />
          </svg>
        `;
      }

      const isFav = loadFavorites(document.body.dataset.userId).includes(lesson.id);
      return `
        <div class="mimo-row ${stateClass}" style="--offset-x: ${offset}%;">
          <div class="mimo-node-anchor">
            <button class="mimo-node-btn" data-lesson="${lesson.id}" aria-label="Fase ${lesson.number}: ${lesson.title}" ${unlocked ? "" : 'aria-disabled="true"'}>
              <span class="mimo-node-icon">${nodeIcon}</span>
              ${unlocked ? "" : '<span class="mimo-lock-badge" aria-hidden="true">🔒</span>'}
            </button>
          </div>
          <div class="mimo-label">
            <div class="mimo-label-meta">
              <span class="mimo-label-phase">FASE ${String(lesson.number).padStart(2, "0")}</span>
              <span class="difficulty-badge ${difficulty.className}">${difficulty.label}</span>
              <button type="button" class="fav-star-btn ${isFav ? "active" : ""}" data-toggle-fav="${lesson.id}" aria-label="Favoritar lição">${isFav ? "★" : "☆"}</button>
            </div>
            <h3 data-lesson="${lesson.id}">${lesson.title}</h3>
            <span class="mimo-label-sub">${done ? `Concluída · +${lesson.xp} XP` : unlocked ? `Montar código · +${lesson.xp} XP` : `Complete a Fase ${lesson.number - 1} para abrir`}</span>
          </div>
        </div>
        ${connectorHtml}
      `;
    }).join("");

    const nextUnitNum = unitNumbers[unitIndex + 1];
    const transitionHtml = nextUnitNum ? `
      <div class="mimo-level-divider ${unitDone === unitLessons.length ? "complete" : ""}">
        <span aria-hidden="true"></span>
        <div>
          <strong>${unitDone === unitLessons.length ? `Nível ${nextUnitNum} desbloqueado` : `Complete o Nível ${unitNum} para avançar`}</strong>
          <small>${unitDone === unitLessons.length ? "Seu próximo caminho está liberado" : `${unitLessons.length - unitDone} fases restantes neste nível`}</small>
        </div>
        <span aria-hidden="true"></span>
      </div>
    ` : "";

    return `
      <section class="mimo-module" aria-labelledby="level-title-${unitNum}">
        <div class="mimo-unit-card ${levelUnlocked ? "" : "locked"}">
          <div class="mimo-unit-top">
            <span class="mimo-unit-kicker">${course.name} · Nível ${unitIndex + 1} de ${unitNumbers.length}</span>
            <span class="mimo-unit-count">${unitDone}/${unitLessons.length} fases · ${levelUnlocked ? "Liberado" : "Bloqueado"}</span>
          </div>
          <h2 id="level-title-${unitNum}">${meta.title}</h2>
          <div class="mimo-unit-bar"><span style="width: ${unitPct}%"></span></div>
        </div>
        <div class="mimo-path-list">${rowsHtml}</div>
      </section>
      ${transitionHtml}
    `;
  }).join("");

  const miniProj = getMiniProjectForCourse(course);
  const miniStepsHtml = miniProj.steps.map((s) => `<li>${escapeHtml(s)}</li>`).join("");

  container.innerHTML = `
    <div class="mimo-hud">
      <button class="journey-back" id="back-to-tracks" type="button">← Voltar para trilhas</button>
      <div class="mimo-stats-bar">
        <span class="hud-pill" title="Experiência acumulada"><span class="hud-coin">&lt;/&gt;</span> ${progress.xp} XP</span>
        <span class="hud-pill" title="Fases concluídas nesta linguagem"><span class="hud-key">🔑</span> ${stats.completed}/${stats.total}</span>
        <span class="hud-pill" title="Sequência de estudos"><span class="hud-flame">🔥</span> ${currentStudyStreak()}</span>
        <span class="hud-pill hud-rank">${rank}</span>
      </div>
    </div>

    <div class="mimo-journey-header">
      <div class="track-icon journey-hero-icon ${course.color}">${getCourseIcon(course.id)}</div>
      <div>
        <span class="eyebrow">JORNADA PROGRESSIVA · DO FÁCIL AO CHEFÃO</span>
        <h1>Trilha de ${course.name}</h1>
        <p>${course.description}. Avance pelos níveis para desbloquear desafios maiores.</p>
      </div>
    </div>

    <div class="mimo-canvas">
      ${unitsHtml}
      <article class="mini-project-card">
        <span class="eyebrow">MINI PROJETO GUIADO · PORTFÓLIO</span>
        <h3>${escapeHtml(miniProj.title)}</h3>
        <p>${escapeHtml(miniProj.desc)}</p>
        <ol class="mini-project-steps">${miniStepsHtml}</ol>
        <div class="mini-project-actions">
          <button type="button" class="button button-dark" data-open-project="${course.id}">Abrir no Editor ↗</button>
          <a class="reset-button" href="/comunidade" style="margin-top: 0; text-decoration: none;">Publicar no portfólio</a>
        </div>
      </article>
    </div>
  `;

  document.getElementById("back-to-tracks").addEventListener("click", () => showPage("trilhas"));
}

function renderLessonFilters() {
  const container = document.getElementById("lesson-filters");
  if (!container) return;
  const chips = [
    { id: "all", label: `Todas (${lessons.length})` },
    ...courses.map((c) => ({ id: c.id, label: `${c.name} (${c.count})` })),
  ];
  container.innerHTML = chips.map((chip) => `
    <button type="button" class="filter-chip ${activeFilterCourse === chip.id ? "active" : ""}" data-filter-course="${chip.id}">
      ${chip.label}
    </button>
  `).join("");
}

function renderLessonList() {
  renderLessonFilters();
  const container = document.getElementById("lesson-list");
  if (!container) return;

  const targetCourses = activeFilterCourse === "all"
    ? courses
    : courses.filter((c) => c.id === activeFilterCourse);

  const query = activeLessonQuery.trim().toLocaleLowerCase("pt-BR");
  const orderedLessons = targetCourses
    .flatMap((course) => getCourseLessons(course.id))
    .filter((lesson) => {
      if (!query) return true;
      const course = courses.find((item) => item.id === lesson.course);
      return `${course.name} ${lesson.title} ${lesson.intro} ${lesson.prompt}`
        .toLocaleLowerCase("pt-BR")
        .includes(query);
    });
  if (!orderedLessons.length) {
    container.innerHTML = '<p class="lesson-empty" role="status">Nenhuma atividade encontrada. Tente outro termo.</p>';
    return;
  }
  const favIds = loadFavorites(document.body.dataset.userId);
  container.innerHTML = orderedLessons.map((lesson) => {
    const done = progress.completed.includes(lesson.id);
    const unlocked = isLessonUnlocked(lesson);
    const isFav = favIds.includes(lesson.id);
    const course = courses.find((item) => item.id === lesson.course);
    const difficulty = getDifficulty(lesson.number, course.count);
    return `<article class="lesson-row ${done ? "completed" : unlocked ? "" : "locked"}">
      <span class="lesson-number">${done ? "✓" : unlocked ? String(lesson.number).padStart(2, "0") : "🔒"}</span>
      <div class="lesson-row-copy"><strong>${lesson.title}</strong><span>${course.name} · Fase ${lesson.number}/${course.count} · ${lesson.duration} min · +${lesson.xp} XP${done ? " · Concluída" : unlocked ? "" : " · Bloqueada"}</span></div>
      <button type="button" class="fav-star-btn ${isFav ? "active" : ""}" data-toggle-fav="${lesson.id}" aria-label="Favoritar lição">${isFav ? "★" : "☆"}</button>
      <span class="difficulty-badge ${difficulty.className}">${difficulty.label}</span>
      <button class="button button-dark" data-lesson="${lesson.id}">${done ? "Revisar" : unlocked ? "Jogar" : "Bloqueada"} <span>${unlocked ? "↗" : "🔒"}</span></button>
    </article>`;
  }).join("");
}

function getMascotLevelIndex() {
  const xp = Math.max(0, progress.xp);
  let levelIndex = 0;
  for (let index = 1; index < mascotLevels.length; index += 1) {
    if (xp < mascotLevels[index].minXp) break;
    levelIndex = index;
  }
  return levelIndex;
}

function renderMascotArtwork(levelIndex) {
  return `
    <div class="mascot-art" role="img" aria-label="Robô programador Byte, nível ${levelIndex + 1}">
      <span class="mascot-orbit"></span>
      <span class="mascot-cape"></span>
      <span class="mascot-backpack"></span>
      <span class="mascot-arm mascot-arm-left"></span>
      <span class="mascot-arm mascot-arm-right"></span>
      <span class="mascot-leg mascot-leg-left"></span>
      <span class="mascot-leg mascot-leg-right"></span>
      <span class="mascot-antenna"></span>
      <span class="mascot-headset mascot-headset-left"></span>
      <span class="mascot-headset mascot-headset-right"></span>
      <span class="mascot-headband"></span>
      <span class="mascot-crown"></span>
      <span class="mascot-ear mascot-ear-left"></span>
      <span class="mascot-ear mascot-ear-right"></span>
      <div class="mascot-head">
        <div class="mascot-visor">
          <span class="mascot-eye"></span>
          <span class="mascot-eye"></span>
          <span class="mascot-mouth"></span>
        </div>
      </div>
      <div class="mascot-body">
        <span class="mascot-code">&lt;/&gt;</span>
        <span class="mascot-core"></span>
      </div>
      <span class="mascot-ground"></span>
    </div>
  `;
}

function renderMascot() {
  const containers = [
    document.getElementById("home-mascot"),
    document.getElementById("profile-mascot"),
  ].filter(Boolean);
  if (!containers.length) return;

  const levelIndex = getMascotLevelIndex();
  const level = mascotLevels[levelIndex];
  const nextLevel = mascotLevels[levelIndex + 1];
  const progressMessage = nextLevel
    ? `${nextLevel.minXp - progress.xp} XP para a próxima forma`
    : "Forma lendária desbloqueada!";

  const mascotHtml = `
    <div class="dev-mascot mascot-stage-${levelIndex + 1}">
      ${renderMascotArtwork(levelIndex)}
      <div class="mascot-caption">
        <strong>Byte</strong>
        <span>Nível ${levelIndex + 1} · ${level.title}</span>
        <small>${progressMessage}</small>
      </div>
    </div>
  `;
  containers.forEach((container) => {
    container.innerHTML = mascotHtml;
  });
}

function renderProgress() {
  const today = new Date();
  const minuteLabel = document.getElementById("minutes-count");
  const goalMinutes = document.getElementById("goal-minutes");
  const percent = Math.min(100, Math.round((progress.weekly[dayKey(today)] || 0) / 10 * 100));
  if (minuteLabel) minuteLabel.textContent = progress.minutes;
  if (goalMinutes) goalMinutes.textContent = `${progress.weekly[dayKey(today)] || 0} de 10 min`;
  document.getElementById("goal-progress-fill").style.width = `${percent}%`;
  document.getElementById("goal-percent").textContent = `${percent}%`;
  document.querySelector(".daily-meter span").style.width = `${percent}%`;
  const streak = currentStudyStreak(today);
  document.getElementById("streak-count").textContent = streak;
  document.getElementById("profile-xp").textContent = progress.xp;
  document.getElementById("profile-lessons").textContent = progress.completed.length;
  document.getElementById("profile-minutes").textContent = progress.minutes;
  const hoursSub = document.getElementById("profile-hours-sub");
  if (hoursSub) {
    const hours = (progress.minutes / 60).toFixed(1);
    hoursSub.textContent = `minutos estudados (${hours}h)`;
  }
  const coursesDoneEl = document.getElementById("profile-courses-done");
  if (coursesDoneEl) {
    const doneCourses = courses.filter((c) => {
      const s = getCourseProgress(c.id);
      return s.total > 0 && s.completed >= s.total;
    }).length;
    coursesDoneEl.textContent = doneCourses;
  }
  document.getElementById("profile-streak").textContent = streak;
  if (typeof populateCertCourses === "function") populateCertCourses();
  document.getElementById("gamification-xp").textContent = progress.xp;
  document.getElementById("gamification-lessons").textContent = progress.completed.length;
  document.getElementById("gamification-streak").textContent = streak;

  const weekday = (today.getDay() + 6) % 7;
  let weeklyMinutesTotal = 0;
  for (let index = 0; index < 7; index += 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - weekday + index);
    const dayMinutes = progress.weekly[dayKey(date)] || 0;
    weeklyMinutesTotal += dayMinutes;
    const height = dayMinutes ? Math.min(95, Math.max(12, dayMinutes * 6)) : 0;
    const bar = document.getElementById(`bar-${index}`);
    bar.style.height = `${height}%`;
    bar.classList.toggle("inactive", dayMinutes === 0);
    bar.setAttribute("aria-label", `${["Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo"][index]}: ${dayMinutes} minutos`);
    bar.title = `${dayMinutes} min`;
  }
  const homeLessonsEl = document.getElementById("home-progress-lessons");
  const homeXpEl = document.getElementById("home-progress-xp");
  const homeMinEl = document.getElementById("home-progress-minutes");
  if (homeLessonsEl) homeLessonsEl.textContent = `${progress.completed.length} / ${lessons.length}`;
  if (homeXpEl) homeXpEl.textContent = String(progress.xp);
  if (homeMinEl) homeMinEl.textContent = String(weeklyMinutesTotal);
  renderMascot();
  renderOverallProgress();
  renderProfileAvatar();
  renderAvatarOptions();
  renderProfileLevel();
  renderProfileAchievements();
  renderProfileTracks();
  renderDailyReview();
  renderDailyChallenge();
  renderNotifications();
}

function renderOverallProgress() {
  const countEl = document.getElementById("overall-progress-count");
  const pctEl = document.getElementById("overall-progress-pct");
  const fillEl = document.getElementById("overall-progress-fill");
  if (!countEl || !pctEl || !fillEl) return;

  const total = lessons.length;
  const done = progress.completed.length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  countEl.textContent = `${done} de ${total} lições`;
  pctEl.textContent = `${pct}%`;
  fillEl.style.width = `${pct}%`;
}

const notifReadStorageKey = `startdev-notif-read-v1:user-${document.body.dataset.userId || "0"}`;

function loadReadNotifIds() {
  try {
    const saved = JSON.parse(localStorage.getItem(notifReadStorageKey) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveReadNotifIds(ids) {
  try {
    localStorage.setItem(notifReadStorageKey, JSON.stringify(ids));
  } catch (error) {
    console.error("Não foi possível salvar notificações lidas.", error);
  }
}

function getNotifications() {
  const today = new Date();
  const todayMin = progress.weekly[dayKey(today)] || 0;
  const dueReviews = getDueReviews(progress.reviews);
  const isGuestUser = document.body.dataset.userId === "0";
  const items = [];

  if (!isDailyChallengeComplete()) {
    items.push({
      id: `challenge-${dayKey(today)}`,
      icon: "⚡",
      title: "Desafio diário disponível",
      body: "Conclua a atividade do dia para ganhar 25 XP extras.",
    });
  }

  if (dueReviews.length > 0) {
    items.push({
      id: `review-${dueReviews.length}`,
      icon: "↻",
      title: `${dueReviews.length} ${dueReviews.length === 1 ? "revisão disponível" : "revisões disponíveis"}`,
      body: "Pratique agora para fixar o conteúdo e ganhar XP.",
    });
  }

  if (todayMin < 10) {
    items.push({
      id: `goal-${dayKey(today)}`,
      icon: "✦",
      title: "Meta diária de 10 min",
      body: `Você já completou ${todayMin} de 10 min hoje. Falta pouco!`,
    });
  } else {
    items.push({
      id: `goal-done-${dayKey(today)}`,
      icon: "✓",
      title: "Meta diária concluída!",
      body: `Você estudou ${todayMin} min hoje. Continue no seu ritmo!`,
    });
  }

  if (progress.completed.length > 0) {
    items.push({
      id: `milestone-${progress.completed.length}`,
      icon: "🏆",
      title: `${progress.completed.length} ${progress.completed.length === 1 ? "lição concluída" : "lições concluídas"}`,
      body: `Você já acumulou ${progress.xp} XP nas trilhas do Start.dev.`,
    });
  }

  if (isGuestUser) {
    items.push({
      id: "guest-account",
      icon: "👤",
      title: "Modo Acesso Livre ativo",
      body: "Crie uma conta ou faça login no perfil para salvar seu nível.",
    });
  }

  return items;
}

function renderNotifications() {
  const listEl = document.getElementById("notif-list");
  const badgeEl = document.getElementById("notif-badge");
  if (!listEl || !badgeEl) return;

  const readIds = loadReadNotifIds();
  const items = getNotifications();
  const unreadCount = items.filter((item) => !readIds.includes(item.id)).length;

  badgeEl.textContent = String(unreadCount);
  badgeEl.hidden = unreadCount === 0;

  listEl.innerHTML = items.map((item) => {
    const isUnread = !readIds.includes(item.id);
    return `
      <div class="notif-item ${isUnread ? "unread" : ""}">
        <span class="notif-item-icon" aria-hidden="true">${item.icon}</span>
        <div>
          <strong>${escapeHtml(item.title)}</strong>
          <p>${escapeHtml(item.body)}</p>
        </div>
      </div>
    `;
  }).join("");
}

function renderDailyReview() {
  const count = document.getElementById("review-count");
  const description = document.getElementById("review-description");
  const button = document.getElementById("review-now");
  if (!count || !description || !button) return;

  const dueReviews = getDueReviews(progress.reviews);
  if (dueReviews.length) {
    const firstLesson = lessons.find((lesson) => lesson.id === dueReviews[0]);
    count.textContent = dueReviews.length;
    description.textContent = `Tente resolver ${firstLesson.title} sem consultar a lição.${dueReviews.length > 1 ? ` Você tem mais ${dueReviews.length - 1} ${dueReviews.length === 2 ? "fase" : "fases"} para revisar.` : ""}`;
    button.dataset.lesson = firstLesson.id;
    button.textContent = dueReviews.length > 1 ? `Começar revisões (${dueReviews.length})` : "Revisar agora";
    button.hidden = false;
    return;
  }

  button.hidden = true;
  if (!progress.completed.length) {
    count.textContent = "0";
    description.textContent = "Conclua uma lição para receber sua primeira revisão.";
    return;
  }

  const nextReview = Object.entries(progress.reviews)
    .sort(([, reviewA], [, reviewB]) => reviewA.dueAt - reviewB.dueAt)[0];
  if (!nextReview) {
    count.textContent = "✓";
    description.textContent = "Tudo em dia. Continue sua trilha para criar novas revisões.";
    return;
  }
  const nextLesson = lessons.find((lesson) => lesson.id === nextReview[0]);
  const date = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" }).format(new Date(nextReview[1].dueAt));
  count.textContent = "✓";
  description.textContent = `Tudo em dia! Próxima revisão: ${nextLesson.title}, em ${date}.`;
}

function renderProfileAvatar() {
  const avatarTargets = [
    document.getElementById("profile-avatar"),
    ...document.querySelectorAll(".sync-avatar"),
  ].filter(Boolean);

  avatarTargets.forEach((avatar) => {
    avatar.textContent = profilePhoto ? "" : profileAvatar || avatar.dataset.initial || "A";
    avatar.style.backgroundImage = profilePhoto ? `url("${profilePhoto}")` : "";
    avatar.classList.toggle("custom", Boolean(profileAvatar) && !profilePhoto);
    avatar.classList.toggle("has-photo", Boolean(profilePhoto));
  });

  const mainAvatar = document.getElementById("profile-avatar");
  if (mainAvatar) {
    mainAvatar.setAttribute("aria-label", profilePhoto ? "Foto de perfil" : "Avatar do perfil");
  }
  const removePhotoButton = document.getElementById("remove-profile-photo");
  if (removePhotoButton) removePhotoButton.hidden = !profilePhoto;
}

function renderAvatarOptions() {
  document.querySelectorAll("[data-avatar-choice]").forEach((button) => {
    const selected = !profilePhoto && button.dataset.avatarChoice === profileAvatar;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
}

async function handleProfilePhotoFile(file) {
  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
  if (!allowedTypes.includes(file.type)) {
    showToast("Escolha uma imagem JPG, PNG ou WEBP.");
    return;
  }
  if (!file.size || file.size > 5 * 1024 * 1024) {
    showToast("A foto precisa ter até 5 MB.");
    return;
  }

  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
    if (!bitmap.width || !bitmap.height || bitmap.width > 12000 || bitmap.height > 12000
      || bitmap.width * bitmap.height > 25000000) {
      throw new Error("Dimensões de imagem inválidas.");
    }

    const side = Math.min(bitmap.width, bitmap.height);
    const sourceX = (bitmap.width - side) / 2;
    const sourceY = (bitmap.height - side) / 2;
    const canvas = document.createElement("canvas");
    canvas.width = 384;
    canvas.height = 384;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Não foi possível processar a imagem.");
    context.drawImage(bitmap, sourceX, sourceY, side, side, 0, 0, canvas.width, canvas.height);

    let photo = canvas.toDataURL("image/webp", 0.82);
    if (!photo.startsWith("data:image/webp;base64,")) {
      photo = canvas.toDataURL("image/jpeg", 0.82);
    }
    if (saveProfilePhoto(photo)) {
      avatarDialog.close();
      showToast("Foto de perfil atualizada!");
    }
  } catch (error) {
    console.error("Não foi possível processar a foto de perfil.", error);
    showToast("Não foi possível abrir essa imagem. Tente outro arquivo.");
  } finally {
    if (bitmap) bitmap.close();
  }
}

function removeProfilePhoto() {
  try {
    localStorage.removeItem(profilePhotoStorageKey);
  } catch (error) {
    console.error("Não foi possível remover sua foto de perfil.", error);
    showToast("Não foi possível remover a foto neste aparelho.");
    return;
  }
  profilePhoto = "";
  renderProfileAvatar();
  renderAvatarOptions();
  showToast("Foto de perfil removida.");
}

function renderProfileLevel() {
  const levelIndex = getMascotLevelIndex();
  const level = mascotLevels[levelIndex];
  const nextLevel = mascotLevels[levelIndex + 1];
  const currentLevelXp = progress.xp - level.minXp;
  const levelXpRange = nextLevel ? nextLevel.minXp - level.minXp : 0;
  const percent = nextLevel && levelXpRange
    ? Math.min(100, Math.round((currentLevelXp / levelXpRange) * 100))
    : 100;

  const views = [
    {
      label: document.getElementById("profile-level-label"),
      xp: document.getElementById("profile-level-xp"),
      bar: document.getElementById("profile-level-bar"),
      next: document.getElementById("profile-level-next"),
    },
    {
      label: document.getElementById("gamification-level-label"),
      xp: document.getElementById("gamification-level-xp"),
      bar: document.getElementById("gamification-level-bar"),
      next: document.getElementById("gamification-level-next"),
    },
  ];
  views.forEach((view) => {
    view.label.textContent = `Nível ${levelIndex + 1} · ${level.title}`;
    view.xp.textContent = nextLevel ? `${currentLevelXp}/${levelXpRange} XP` : `${progress.xp} XP`;
    view.bar.style.width = `${percent}%`;
    view.next.textContent = nextLevel
      ? `Faltam ${nextLevel.minXp - progress.xp} XP para ${nextLevel.title}`
      : "Você desbloqueou a forma lendária do Byte!";
  });
}

function renderProfileAchievements() {
  const containers = [
    document.getElementById("profile-achievements"),
    document.getElementById("gamification-achievements"),
  ].filter(Boolean);
  if (!containers.length) return;

  const completedLessons = progress.completed.length;
  const achievements = [
    { icon: "&lt;/&gt;", title: "Primeiro commit", description: "Conclua sua primeira lição", value: completedLessons, target: 1, unit: "lições" },
    { icon: "🐛", title: "Caçador de bugs", description: "Complete 10 lições", value: completedLessons, target: 10, unit: "lições" },
    { icon: "✦", title: "XP em órbita", description: "Acumule 500 XP", value: progress.xp, target: 500, unit: "XP" },
    { icon: "🔥", title: "Ritmo constante", description: "Mantenha uma sequência de 3 dias", value: currentStudyStreak(), target: 3, unit: "dias" },
  ];

  const markup = achievements.map((achievement) => {
    const current = Math.min(achievement.value, achievement.target);
    const percent = Math.round((current / achievement.target) * 100);
    const unlocked = current >= achievement.target;
    return `
      <article class="profile-achievement ${unlocked ? "unlocked" : "locked"}">
        <span class="achievement-icon" aria-hidden="true">${achievement.icon}</span>
        <div class="achievement-details">
          <div class="achievement-heading">
            <strong>${achievement.title}</strong>
            <span>${unlocked ? "Conquistada" : `${current}/${achievement.target} ${achievement.unit}`}</span>
          </div>
          <p>${achievement.description}</p>
          <div class="achievement-progress" role="progressbar" aria-label="${achievement.title}" aria-valuenow="${current}" aria-valuemin="0" aria-valuemax="${achievement.target}">
            <span style="width: ${percent}%"></span>
          </div>
        </div>
      </article>
    `;
  }).join("");
  containers.forEach((container) => {
    container.innerHTML = markup;
  });
}

function renderProfileTracks() {
  const container = document.getElementById("profile-tracks");
  if (!container) return;

  const inProgress = courses
    .map((course) => ({ course, stats: getCourseProgress(course.id) }))
    .filter(({ stats }) => stats.completed > 0 && stats.completed < stats.total)
    .sort((a, b) => b.stats.percent - a.stats.percent)
    .slice(0, 3);
  const featuredTracks = inProgress.length
    ? inProgress
    : courses.slice(0, 3).map((course) => ({ course, stats: getCourseProgress(course.id) }));

  container.innerHTML = featuredTracks.map(({ course, stats }) => `
    <button class="profile-track-entry" type="button" data-course="${course.id}" aria-label="Abrir trilha de ${course.name}">
      <span class="profile-track-icon ${course.color}">${getCourseIcon(course.id)}</span>
      <span class="profile-track-details">
        <strong>${course.name}</strong>
        <span>${stats.completed}/${stats.total} fases</span>
        <span class="profile-track-progress"><span style="width: ${stats.percent}%"></span></span>
      </span>
      <span class="profile-track-arrow" aria-hidden="true">→</span>
    </button>
  `).join("");
}

function loadLastLessonId() {
  try {
    const savedId = localStorage.getItem(lastLessonStorageKey) || "";
    return lessons.some((item) => item.id === savedId) ? savedId : "";
  } catch {
    return "";
  }
}

function saveLastLessonId(lessonId) {
  try {
    localStorage.setItem(lastLessonStorageKey, lessonId);
  } catch (error) {
    console.error("Não foi possível salvar a última aula acessada.", error);
  }
}

function updateContinueCard() {
  const orderedLessons = courses.flatMap((course) => getCourseLessons(course.id));
  const lastLessonId = loadLastLessonId();
  const lastLesson = lastLessonId ? lessons.find((item) => item.id === lastLessonId) : null;

  let nextLesson = null;
  if (lastLesson) {
    const sameCourseLessons = getCourseLessons(lastLesson.course);
    nextLesson = sameCourseLessons.find((l) => !progress.completed.includes(l.id) && isLessonUnlocked(l));
  }
  if (!nextLesson) {
    nextLesson = orderedLessons.find((lesson) => !progress.completed.includes(lesson.id) && isLessonUnlocked(lesson)) || orderedLessons[0];
  }

  const course = courses.find((item) => item.id === nextLesson.course);
  const courseLessons = getCourseLessons(course.id);
  const stats = getCourseProgress(course.id);
  const remainingMinutes = courseLessons
    .filter((l) => !progress.completed.includes(l.id))
    .reduce((sum, l) => sum + l.duration, 0);

  const difficulty = getDifficulty(nextLesson.number, course.count);
  const isReview = progress.completed.includes(nextLesson.id);

  document.querySelector(".continue-kicker").textContent = `${course.name.toUpperCase()} · FASE ${String(nextLesson.number).padStart(2, "0")} DE ${course.count} (${difficulty.label.toUpperCase()})`;
  document.querySelector(".continue-card h2").textContent = nextLesson.title;
  document.querySelector(".continue-description").textContent = nextLesson.intro;

  const lastLessonEl = document.getElementById("continue-last-lesson");
  if (lastLessonEl) {
    if (lastLesson) {
      const lastCourse = courses.find((item) => item.id === lastLesson.course);
      lastLessonEl.textContent = `Última aula acessada: ${lastLesson.title} (${lastCourse ? lastCourse.name : ""})`;
    } else {
      lastLessonEl.textContent = "Última aula acessada: Nenhuma iniciada ainda";
    }
  }

  const trackStatusEl = document.getElementById("continue-track-status");
  const percentEl = document.getElementById("continue-percent");
  const fillEl = document.getElementById("continue-progress-fill");
  if (trackStatusEl) trackStatusEl.textContent = `Trilha ${course.name} (${stats.completed}/${stats.total} fases)`;
  if (percentEl) percentEl.textContent = `${stats.percent}%`;
  if (fillEl) fillEl.style.width = `${stats.percent}%`;

  const remainingText = remainingMinutes > 0
    ? `~${remainingMinutes} min para terminar a trilha`
    : "Trilha 100% concluída!";
  document.querySelector(".duration").innerHTML = `<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="7.5"/><path d="M10 5.8V10l2.8 1.8"/></svg> ${nextLesson.duration} min · ${remainingText}`;

  const button = document.querySelector(".continue-copy [data-lesson]");
  button.dataset.lesson = nextLesson.id;
  button.innerHTML = `${isReview ? "Revisar fase" : "Continuar aprendendo"} <span>↗</span>`;
}

function dayKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function showPage(name) {
  document.querySelectorAll(".page-section").forEach((section) => section.classList.toggle("active", section.id === `page-${name}`));
  document.querySelectorAll("[data-page]").forEach((button) => {
    const activeTarget = name === "jornada" ? "trilhas" : name;
    const isActive = button.dataset.page === activeTarget;
    button.classList.toggle("active", isActive);
    if (button.classList.contains("mobile-nav-link")) {
      if (isActive) button.setAttribute("aria-current", "page");
      else button.removeAttribute("aria-current");
    }
  });
  const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  window.scrollTo({ top: 0, behavior });
}

async function loadLessonComments(lessonId) {
  const listEl = document.getElementById("lesson-comment-list");
  if (!listEl) return;
  try {
    const res = await fetch(`/api/licoes/${encodeURIComponent(lessonId)}/comentarios`);
    if (!res.ok) throw new Error("fetch_error");
    const data = await res.json();
    const comments = data.comments || [];
    if (!comments.length) {
      listEl.innerHTML = `<p style="margin:0;color:#94a3b8;font-size:12px;">Nenhuma dúvida enviada nesta lição ainda. Seja o primeiro!</p>`;
      return;
    }
    listEl.innerHTML = comments.map((c) => `
      <div class="duo-comment-item">
        <strong>${escapeHtml(c.autor)} · ${escapeHtml(c.criado_em)}</strong>
        <p>${escapeHtml(c.texto)}</p>
      </div>
    `).join("");
  } catch {
    listEl.innerHTML = `<p style="margin:0;color:#fca5a5;font-size:12px;">Não foi possível carregar as dúvidas.</p>`;
  }
}

function openLesson(lessonId) {
  const lesson = lessons.find((item) => item.id === lessonId);
  if (!lesson) return;

  if (!isLessonUnlocked(lesson)) {
    const course = courses.find((item) => item.id === lesson.course);
    showToast(`Conclua a Fase ${lesson.number - 1} de ${course.name} para desbloquear!`);
    return;
  }

  activeLesson = lesson;
  activeCourseId = lesson.course;
  saveLastLessonId(lesson.id);
  updateContinueCard();
  lessonCheckState = "idle";
  lessonHintShown = false;
  lessonQuizState = "none";
  lessonQuizChoice = null;
  lessonDrawerTab = "";
  placedTokenIds = [];

  const combined = [...lesson.tokens, ...lesson.distractors].map((text, idx) => ({
    id: idx,
    text,
    used: false,
  }));
  currentBank = shuffleArray(combined);

  renderLesson();
  document.getElementById("lesson-dialog").showModal();
}

function getMentorDialogue() {
  if (lessonCheckState === "correct") {
    return "Aí sim! Você montou certinho. Cada tentativa te deixa mais forte.";
  }
  if (lessonCheckState === "wrong") {
    return "Quase! Errar faz parte. Vamos tentar outra sequência juntos.";
  }
  if (lessonHintShown) {
    return "Dica liberada! Leia com calma e descubra o caminho, sem pressa.";
  }
  if (activeLesson.number === 1) {
    return "Oi, eu sou o Byte, seu parceiro de código. Vamos aprender juntos?";
  }

  const course = courses.find((item) => item.id === activeLesson.course);
  const difficulty = getDifficulty(activeLesson.number, course.count);
  if (difficulty.className === "hard" || difficulty.className === "boss") {
    return "Esse desafio é mais puxado. Quebre em partes e vamos resolver juntos.";
  }

  const messages = [
    "Vamos por partes: escolha um bloco de cada vez.",
    "Leia o desafio com calma. Você não precisa acertar de primeira.",
    "Confie no que já aprendeu e teste uma ideia por vez.",
    "Um passo de cada vez. Você está no caminho certo!",
  ];
  return messages[(activeLesson.number - 2) % messages.length];
}

function renderLesson() {
  const course = courses.find((item) => item.id === activeLesson.course);
  const difficulty = getDifficulty(activeLesson.number, course.count);
  const progressPct = lessonCheckState === "correct" ? 100 : placedTokenIds.length ? 65 : 35;
  const mascotLevelIndex = getMascotLevelIndex();

  const placedChipsHtml = placedTokenIds.map((id) => {
    const tok = currentBank.find((t) => t.id === id);
    return `<button type="button" class="duo-chip placed" data-remove-token="${tok.id}" ${lessonCheckState !== "idle" ? "disabled" : ""}>${escapeHtml(tok.text)}</button>`;
  }).join("");

  const bankChipsHtml = currentBank.map((tok) => `
    <button type="button" class="duo-chip ${tok.used ? "used" : ""}" data-add-token="${tok.id}" ${tok.used || lessonCheckState !== "idle" ? "disabled" : ""}>
      ${escapeHtml(tok.text)}
    </button>
  `).join("");

  let footerLeftHtml = `<button type="button" class="duo-skip-btn" id="skip-lesson-btn">Pular</button>`;
  let footerRightText = "Verificar";
  let footerClass = "";

  if (lessonCheckState === "correct") {
    footerClass = "correct";
    footerRightText = "Continuar";
    footerLeftHtml = `
      <div class="duo-feedback-msg">
        <span class="duo-feedback-icon">✓</span>
        <div>
          <strong>Excelente!</strong>
          <span>+${activeLesson.xp} XP · ${course.name}</span>
        </div>
      </div>
    `;
  } else if (lessonCheckState === "wrong") {
    footerClass = "wrong";
    footerRightText = "Tentar de novo";
    footerLeftHtml = `
      <div class="duo-feedback-msg">
        <span class="duo-feedback-icon">✕</span>
        <div>
          <strong>Quase lá! Resposta correta:</strong>
          <span>${escapeHtml(activeLesson.tokens.join(" "))}</span>
        </div>
      </div>
    `;
  }

  const isFav = loadFavorites(document.body.dataset.userId).includes(activeLesson.id);
  const currentNote = loadLessonNotes(document.body.dataset.userId)[activeLesson.id] || "";

  if (lessonQuizState !== "none") {
    const quiz = getQuizForLesson(activeLesson, course);
    const quizMood = lessonQuizState === "answered"
      ? (lessonQuizChoice === quiz.answer ? "happy" : "sad")
      : "idle";
    const quizMoodClass = quizMood === "happy" ? "byte-happy" : quizMood === "sad" ? "byte-sad" : "";
    const quizRowClass = quizMood === "happy" ? "is-happy" : quizMood === "sad" ? "is-sad" : "";
    const quizMentorMsg = quizMood === "happy"
      ? "Acertou em cheio! Você entendeu direitinho! 🎉"
      : quizMood === "sad"
        ? "Poxa, não foi dessa vez… Leia a explicação aqui embaixo!"
        : "Escolha a alternativa que faz mais sentido:";
    const quizFxHtml = quizMood === "happy"
      ? `<div class="byte-reaction-fx" aria-hidden="true"><span class="byte-fx-item">✦</span><span class="byte-fx-item">★</span><span class="byte-fx-item">🎉</span></div>`
      : quizMood === "sad"
        ? `<span class="byte-tear" aria-hidden="true"></span>`
        : "";
    const quizOptionsHtml = quiz.options.map((opt, idx) => {
      let cls = "duo-quiz-opt";
      if (lessonQuizState === "asked" && lessonQuizChoice === idx) cls += " selected";
      if (lessonQuizState === "answered") {
        if (idx === quiz.answer) cls += " correct";
        else if (lessonQuizChoice === idx) cls += " wrong";
      }
      return `<button type="button" class="${cls}" data-quiz-choice="${idx}" ${lessonQuizState === "answered" ? "disabled" : ""}>${escapeHtml(opt)}</button>`;
    }).join("");

    document.getElementById("lesson-content").innerHTML = `
      <header class="duo-topbar">
        <button type="button" class="duo-close" id="close-lesson" aria-label="Fechar lição">×</button>
        <div class="duo-progress-track"><span id="lesson-progress" style="width: 90%"></span></div>
        <span class="duo-phase-pill">QUIZ RÁPIDO · ${course.name.toUpperCase()}</span>
      </header>
      <main class="duo-stage">
        <h2 class="duo-heading" id="lesson-title">Quiz rápido de fixação</h2>
        <div class="duo-prompt-row ${quizRowClass}" style="margin-bottom: 16px;">
          <div class="duo-mascot mascot-stage-${mascotLevelIndex + 1} ${quizMoodClass}">
            ${quizFxHtml}
            ${renderMascotArtwork(mascotLevelIndex)}
          </div>
          <div class="duo-bubble">
            <span class="duo-bubble-icon" aria-hidden="true">&lt;/&gt;</span>
            <div class="duo-bubble-copy">
              <span class="duo-mentor-name">BYTE · SEU PARCEIRO</span>
              <span class="duo-mentor-message">${escapeHtml(quizMentorMsg)}</span>
            </div>
          </div>
        </div>
        <div class="duo-quiz-card">
          <strong style="font-size: 16px; line-height: 1.45; display: block;">${escapeHtml(quiz.question)}</strong>
          <div class="duo-quiz-options">${quizOptionsHtml}</div>
          ${lessonQuizState === "answered" ? `
            <div class="duo-quiz-explain">
              <strong>Por que essa é a certa:</strong> ${escapeHtml(quiz.explanation)}
            </div>
          ` : ""}
        </div>
      </main>
      <footer class="duo-footer ${quizMood === "sad" ? "wrong" : lessonQuizState === "answered" ? "correct" : ""}">
        <div class="duo-footer-inner">
          <button type="button" class="duo-skip-btn" id="skip-quiz-btn">Pular quiz</button>
          <button type="button" class="duo-check-btn" id="check-quiz-btn" ${lessonQuizState === "asked" && lessonQuizChoice === null ? "disabled" : ""}>
            ${lessonQuizState === "answered" ? "Concluir lição" : "Responder"}
          </button>
        </div>
      </footer>
    `;

    document.getElementById("close-lesson").addEventListener("click", () => document.getElementById("lesson-dialog").close());
    document.querySelectorAll("[data-quiz-choice]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (lessonQuizState !== "asked") return;
        lessonQuizChoice = Number(btn.dataset.quizChoice);
        renderLesson();
      });
    });
    document.getElementById("skip-quiz-btn").addEventListener("click", completeLesson);
    document.getElementById("check-quiz-btn").addEventListener("click", () => {
      if (lessonQuizState === "answered") {
        completeLesson();
        return;
      }
      if (lessonQuizChoice === null) return;
      lessonQuizState = "answered";
      renderLesson();
    });
    return;
  }

  document.getElementById("lesson-content").innerHTML = `
    <header class="duo-topbar">
      <button type="button" class="duo-close" id="close-lesson" aria-label="Fechar lição">×</button>
      <div class="duo-progress-track"><span id="lesson-progress" style="width: ${progressPct}%"></span></div>
      <button type="button" class="duo-mini-btn ${isFav ? "fav-active" : ""}" id="lesson-fav-btn" title="Favoritar lição">${isFav ? "★ Favorita" : "☆ Favoritar"}</button>
      <span class="duo-phase-pill">${course.name.toUpperCase()} · ${difficulty.label.toUpperCase()}</span>
    </header>

    <main class="duo-stage">
      <h2 class="duo-heading" id="lesson-title">${escapeHtml(activeLesson.heading)}</h2>

      <div class="duo-prompt-row ${lessonCheckState === "correct" ? "is-happy" : lessonCheckState === "wrong" ? "is-sad" : ""}">
        <div class="duo-mascot mascot-stage-${mascotLevelIndex + 1} ${lessonCheckState === "correct" ? "byte-happy" : lessonCheckState === "wrong" ? "byte-sad" : ""}">
          ${lessonCheckState === "correct"
            ? `<div class="byte-reaction-fx" aria-hidden="true"><span class="byte-fx-item">✦</span><span class="byte-fx-item">★</span><span class="byte-fx-item">🎉</span></div>`
            : lessonCheckState === "wrong"
              ? `<span class="byte-tear" aria-hidden="true"></span>`
              : ""}
          ${renderMascotArtwork(mascotLevelIndex)}
        </div>
        <div class="duo-bubble">
          <span class="duo-bubble-icon" aria-hidden="true">&lt;/&gt;</span>
          <div class="duo-bubble-copy">
            <span class="duo-mentor-name">BYTE · SEU PARCEIRO</span>
            <span class="duo-mentor-message" id="duo-mentor-message">${escapeHtml(getMentorDialogue())}</span>
            <span class="duo-prompt-label">DESAFIO</span>
            <span class="duo-prompt-text">${escapeHtml(activeLesson.prompt)}</span>
          </div>
        </div>
      </div>

      <div class="duo-answer-zone" aria-label="Monte sua resposta aqui">
        ${placedChipsHtml}
      </div>

      <div class="duo-bank" aria-label="Blocos disponíveis">
        ${bankChipsHtml}
      </div>

      <div class="duo-hint-wrap">
        <button type="button" class="duo-hint-btn" id="hint-toggle">Precisa de uma dica?</button>
        <div class="duo-hint-text" id="hint-box" hidden>${escapeHtml(activeLesson.hint)}</div>
      </div>
      ${lessonCheckState === "wrong" ? `
        <div class="duo-wrong-hint">
          <strong>Por que não bateu:</strong> ${escapeHtml(activeLesson.hint)}
        </div>
      ` : ""}

      <div class="duo-study-drawer">
        <div class="duo-study-tabs">
          <button type="button" class="duo-mini-btn ${lessonDrawerTab === "notes" ? "active" : ""}" data-drawer-tab="notes">📝 Minhas anotações</button>
          <button type="button" class="duo-mini-btn ${lessonDrawerTab === "comments" ? "active" : ""}" data-drawer-tab="comments">💬 Dúvidas da lição</button>
        </div>
        ${lessonDrawerTab === "notes" ? `
          <div class="duo-drawer-panel">
            <textarea class="duo-notes-textarea" id="lesson-note-textarea" placeholder="Escreva um resumo ou lembrete sobre esta aula...">${escapeHtml(currentNote)}</textarea>
            <div style="display:flex; justify-content:flex-end; margin-top:8px;">
              <button type="button" class="duo-mini-btn active" id="save-lesson-note-btn">Salvar anotação</button>
            </div>
          </div>
        ` : ""}
        ${lessonDrawerTab === "comments" ? `
          <div class="duo-drawer-panel">
            <div class="duo-comment-list" id="lesson-comment-list"><p style="margin:0;color:#94a3b8;font-size:12px;">Carregando dúvidas...</p></div>
            <form class="duo-comment-form" id="lesson-comment-form">
              <input type="text" id="lesson-comment-input" placeholder="Tire sua dúvida ou ajude outro aluno..." maxlength="500" required>
              <button type="submit" class="duo-mini-btn active">Enviar</button>
            </form>
          </div>
        ` : ""}
      </div>
    </main>

    <footer class="duo-footer ${footerClass}">
      <div class="duo-footer-inner">
        ${footerLeftHtml}
        <button type="button" class="duo-check-btn" id="check-answer" ${lessonCheckState === "idle" && placedTokenIds.length === 0 ? "disabled" : ""}>
          ${footerRightText}
        </button>
      </div>
    </footer>
  `;

  document.getElementById("lesson-fav-btn").addEventListener("click", () => {
    const added = toggleFavoriteLesson(document.body.dataset.userId, activeLesson.id);
    showToast(added ? "Lição adicionada aos favoritos!" : "Removida dos favoritos.");
    renderLessonList();
    if (document.getElementById("page-jornada").classList.contains("active")) renderJourney(activeLesson.course);
    if (typeof renderGuideViews === "function") renderGuideViews();
    renderLesson();
  });

  document.querySelectorAll("[data-drawer-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      lessonDrawerTab = lessonDrawerTab === btn.dataset.drawerTab ? "" : btn.dataset.drawerTab;
      renderLesson();
    });
  });

  const saveNoteBtn = document.getElementById("save-lesson-note-btn");
  if (saveNoteBtn) {
    saveNoteBtn.addEventListener("click", () => {
      const txt = document.getElementById("lesson-note-textarea").value;
      saveLessonNote(document.body.dataset.userId, activeLesson.id, txt);
      if (typeof renderGuideViews === "function") renderGuideViews();
      showToast("Anotação salva!");
    });
  }

  if (lessonDrawerTab === "comments") {
    loadLessonComments(activeLesson.id);
    const commentForm = document.getElementById("lesson-comment-form");
    if (commentForm) {
      commentForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const input = document.getElementById("lesson-comment-input");
        const texto = input.value.trim();
        if (!texto) return;
        const csrfToken = document.querySelector('input[name="csrf_token"]')?.value || "";
        try {
          const res = await fetch(`/api/licoes/${encodeURIComponent(activeLesson.id)}/comentarios`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "X-CSRF-Token": csrfToken },
            body: JSON.stringify({ texto }),
          });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            showToast(err.error || "Não foi possível enviar o comentário.");
            return;
          }
          input.value = "";
          loadLessonComments(activeLesson.id);
        } catch {
          showToast("Erro de conexão ao enviar dúvida.");
        }
      });
    }
  }

  document.getElementById("close-lesson").addEventListener("click", () => {
    document.getElementById("lesson-dialog").close();
  });

  const hintBtn = document.getElementById("hint-toggle");
  if (hintBtn) {
    hintBtn.addEventListener("click", () => {
      const box = document.getElementById("hint-box");
      box.hidden = !box.hidden;
      lessonHintShown = !box.hidden;
      document.getElementById("duo-mentor-message").textContent = getMentorDialogue();
    });
  }

  document.querySelectorAll("[data-add-token]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (lessonCheckState !== "idle") return;
      const id = Number(btn.dataset.addToken);
      const tok = currentBank.find((t) => t.id === id);
      if (!tok || tok.used) return;
      tok.used = true;
      placedTokenIds.push(id);
      renderLesson();
    });
  });

  document.querySelectorAll("[data-remove-token]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (lessonCheckState !== "idle") return;
      const id = Number(btn.dataset.removeToken);
      const tok = currentBank.find((t) => t.id === id);
      if (tok) tok.used = false;
      placedTokenIds = placedTokenIds.filter((itemId) => itemId !== id);
      renderLesson();
    });
  });

  const skipBtn = document.getElementById("skip-lesson-btn");
  if (skipBtn) {
    skipBtn.addEventListener("click", () => {
      document.getElementById("lesson-dialog").close();
      showToast("Fase pulada. Volte quando quiser!");
    });
  }

  document.getElementById("check-answer").addEventListener("click", handleCheckOrContinue);
}

function handleCheckOrContinue() {
  if (lessonCheckState === "correct") {
    lessonQuizState = "asked";
    lessonQuizChoice = null;
    renderLesson();
    return;
  }

  if (lessonCheckState === "wrong") {
    lessonCheckState = "idle";
    placedTokenIds = [];
    currentBank.forEach((t) => { t.used = false; });
    renderLesson();
    return;
  }

  if (placedTokenIds.length === 0) return;

  const userTokens = placedTokenIds.map((id) => currentBank.find((t) => t.id === id).text);
  const isCorrect =
    userTokens.length === activeLesson.tokens.length &&
    userTokens.every((txt, idx) => txt === activeLesson.tokens[idx]);

  lessonCheckState = isCorrect ? "correct" : "wrong";
  renderLesson();
}

function completeLesson() {
  const wasComplete = progress.completed.includes(activeLesson.id);
  const previousXp = progress.xp;
  const previousLevelIndex = getMascotLevelIndex();
  const today = dayKey(new Date());
  const dailyChallenge = getDailyChallenge();
  const completesDailyChallenge = dailyChallenge?.id === activeLesson.id && !isDailyChallengeComplete();

  if (!wasComplete) {
    progress.completed.push(activeLesson.id);
    progress.xp += activeLesson.xp;
  }
  if (!wasComplete || completesDailyChallenge) {
    progress.minutes += activeLesson.duration;
    progress.weekly[today] = (progress.weekly[today] || 0) + activeLesson.duration;
    if (progress.lastStudy !== today) {
      if (progress.lastStudy) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        progress.streak = progress.lastStudy === dayKey(yesterday) ? progress.streak + 1 : 1;
      } else {
        progress.streak = 1;
      }
      progress.lastStudy = today;
    }
  }
  if (completesDailyChallenge) {
    progress.xp += 25;
    progress.dailyChallenges[today] = activeLesson.id;
  }

  const scheduledReviews = scheduleReviewAfterSuccess(progress.reviews, activeLesson.id);
  const reviewChanged = scheduledReviews !== progress.reviews;
  if (reviewChanged) progress.reviews = scheduledReviews;

  const progressChanged = !wasComplete || reviewChanged || completesDailyChallenge;
  if (progressChanged) {
    saveProgress();
  }

  if (!wasComplete || completesDailyChallenge) {
    renderCourseCards(document.getElementById("all-tracks-grid"), true);
    renderLessonList();
    renderProgress();
    updateContinueCard();
    if (rankingOptIn) syncRankingProgress();
    animateGamificationReward(progress.xp - previousXp, getMascotLevelIndex() > previousLevelIndex);
    if (document.getElementById("page-jornada").classList.contains("active")) {
      renderJourney(activeLesson.course);
    }
  } else if (reviewChanged) {
    renderDailyReview();
  }

  const course = courses.find((item) => item.id === activeLesson.course);
  const nextPhase = lessons.find(
    (item) => item.course === activeLesson.course && item.number === activeLesson.number + 1
  );
  const nextDifficulty = nextPhase ? getDifficulty(nextPhase.number, course.count) : null;

  document.getElementById("lesson-content").innerHTML = `
    <header class="duo-topbar">
      <button type="button" class="duo-close" id="close-lesson" aria-label="Fechar lição">×</button>
      <div class="duo-progress-track"><span id="lesson-progress" style="width: 100%"></span></div>
      <span class="duo-phase-pill">${course.name.toUpperCase()} · CONCLUÍDA</span>
    </header>
    <div class="duo-success-screen">
      <div class="duo-success-badge">${nextPhase ? "✓" : "🏆"}</div>
      <span class="duo-phase-pill">FASE ${String(activeLesson.number).padStart(2, "0")} DE ${course.count}</span>
      <h2>${nextPhase ? (wasComplete ? "Revisão concluída!" : `Fase ${activeLesson.number} vencida!`) : `Você dominou ${course.name}!`}</h2>
      <p>${nextPhase
        ? `A Fase ${nextPhase.number} (${nextDifficulty.label}) já está desbloqueada esperando por você.`
        : `Parabéns! Você completou todas as ${course.count} fases da jornada de ${course.name}.`
      }</p>
      <span class="duo-xp-pill">✦ +${wasComplete ? 0 : activeLesson.xp} XP · +${wasComplete ? 0 : activeLesson.duration} min</span>
      <div class="duo-success-actions">
        ${nextPhase ? `<button class="duo-check-btn" style="width: 100%;" id="next-phase-btn">Avançar para Fase ${nextPhase.number} (${nextDifficulty.label}) →</button>` : ""}
        <button class="duo-skip-btn" style="width: 100%;" id="view-journey-btn">Ver trilha de ${course.name}</button>
      </div>
    </div>
  `;

  document.getElementById("close-lesson").addEventListener("click", () => {
    document.getElementById("lesson-dialog").close();
  });

  if (nextPhase) {
    document.getElementById("next-phase-btn").addEventListener("click", () => {
      openLesson(nextPhase.id);
    });
  }

  document.getElementById("view-journey-btn").addEventListener("click", () => {
    document.getElementById("lesson-dialog").close();
    startCourse(activeLesson.course);
    showToast(wasComplete ? "Revisão concluída!" : nextPhase ? `Fase ${nextPhase.number} desbloqueada!` : `Jornada de ${course.name} completa!`);
  });
}

function startCourse(courseId) {
  renderJourney(courseId);
  showPage("jornada");
}

function showToast(message) {
  const toast = document.getElementById("toast");
  toast.textContent = message;
  toast.classList.add("visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("visible"), 3000);
}

function animateGamificationReward(xpGained, leveledUp) {
  const xpCard = document.querySelector(".gamification-stat-card");
  const levelCard = document.querySelector(".gamification-level-card");
  if (xpCard && xpGained > 0) {
    xpCard.classList.remove("xp-earned");
    void xpCard.offsetWidth;
    xpCard.classList.add("xp-earned");
    xpCard.addEventListener("animationend", () => xpCard.classList.remove("xp-earned"), { once: true });
  }
  if (leveledUp && levelCard) {
    levelCard.classList.remove("level-up");
    void levelCard.offsetWidth;
    levelCard.classList.add("level-up");
    levelCard.addEventListener("animationend", () => levelCard.classList.remove("level-up"), { once: true });
    setByteMessage("Nível novo desbloqueado! Continue assim — estou muito orgulhoso de você.");
    showToast("Parabéns! Você subiu de nível!");
  } else if (xpGained > 0) {
    setByteMessage(`Boa! Você ganhou ${xpGained} XP. Cada passo conta.`);
  }
}

document.addEventListener("click", (event) => {
  const avatarChoice = event.target.closest("[data-avatar-choice]");
  if (avatarChoice) {
    if (saveProfileAvatar(avatarChoice.dataset.avatarChoice)) {
      document.getElementById("avatar-dialog").close();
      showToast("Avatar atualizado!");
    }
    return;
  }
  const filterBtn = event.target.closest("[data-filter-course]");
  if (filterBtn) {
    activeFilterCourse = filterBtn.dataset.filterCourse;
    renderLessonList();
    return;
  }
  const pageButton = event.target.closest("[data-page]");
  if (pageButton) {
    event.preventDefault();
    showPage(pageButton.dataset.page);
    return;
  }
  const favBtn = event.target.closest("[data-toggle-fav]");
  if (favBtn) {
    event.stopPropagation();
    const added = toggleFavoriteLesson(document.body.dataset.userId, favBtn.dataset.toggleFav);
    showToast(added ? "Adicionada aos favoritos!" : "Removida dos favoritos.");
    renderLessonList();
    if (document.getElementById("page-jornada").classList.contains("active")) {
      renderJourney(activeCourseId);
    }
    if (typeof renderGuideViews === "function") renderGuideViews();
    return;
  }
  const projectBtn = event.target.closest("[data-open-project]");
  if (projectBtn) {
    const course = courses.find((c) => c.id === projectBtn.dataset.openProject);
    if (course && typeof openProjectInEditor === "function") {
      openProjectInEditor(getMiniProjectForCourse(course));
    }
    return;
  }
  const lessonButton = event.target.closest("[data-lesson]");
  if (lessonButton) {
    openLesson(lessonButton.dataset.lesson);
    return;
  }
  const courseButton = event.target.closest("[data-course]");
  if (courseButton) startCourse(courseButton.dataset.course);
});

document.getElementById("lesson-dialog").addEventListener("click", (event) => {
  if (event.target === event.currentTarget) event.currentTarget.close();
});
const avatarDialog = document.getElementById("avatar-dialog");
document.getElementById("edit-profile-avatar").addEventListener("click", () => {
  renderAvatarOptions();
  avatarDialog.showModal();
});
document.getElementById("close-avatar-dialog").addEventListener("click", () => avatarDialog.close());
avatarDialog.addEventListener("click", (event) => {
  if (event.target === event.currentTarget) avatarDialog.close();
});
const profilePhotoInput = document.getElementById("profile-photo-input");
document.getElementById("choose-profile-photo").addEventListener("click", () => profilePhotoInput.click());
profilePhotoInput.addEventListener("change", async () => {
  const file = profilePhotoInput.files[0];
  if (file) await handleProfilePhotoFile(file);
  profilePhotoInput.value = "";
});
document.getElementById("remove-profile-photo").addEventListener("click", removeProfilePhoto);
const nameDialog = document.getElementById("name-dialog");
const profileNameInput = document.getElementById("profile-name-input");
document.getElementById("edit-profile-name").addEventListener("click", () => {
  nameDialog.showModal();
  profileNameInput.focus();
  profileNameInput.select();
});
document.getElementById("close-name-dialog").addEventListener("click", () => nameDialog.close());
nameDialog.addEventListener("click", (event) => {
  if (event.target === event.currentTarget) nameDialog.close();
});
document.getElementById("reset-progress").addEventListener("click", () => {
  if (!window.confirm("Quer recomeçar? Seu progresso salvo neste aparelho será apagado.")) return;
  progress = normalizeProgress(null, defaultProgress, lessons);
  saveProgress();
  try { localStorage.removeItem(lastLessonStorageKey); } catch {}
  renderCourseCards(document.getElementById("all-tracks-grid"), true);
  renderLessonList();
  renderProgress();
  updateContinueCard();
  if (rankingOptIn) syncRankingProgress();
  if (document.getElementById("page-jornada").classList.contains("active")) {
    renderJourney(activeCourseId);
  }
  showToast("Tudo pronto para começar de novo.");
});
const weekdayNames = ["DOMINGO", "SEGUNDA-FEIRA", "TERÇA-FEIRA", "QUARTA-FEIRA", "QUINTA-FEIRA", "SEXTA-FEIRA", "SÁBADO"];
const monthNames = ["JANEIRO", "FEVEREIRO", "MARÇO", "ABRIL", "MAIO", "JUNHO", "JULHO", "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"];
const today = new Date();
const hour = today.getHours();
const greetingInfo = hour >= 5 && hour < 12
  ? { label: "Bom dia", icon: "☀" }
  : hour >= 12 && hour < 18
    ? { label: "Boa tarde", icon: "🌤" }
    : { label: "Boa noite", icon: "☾" };

document.querySelector(".welcome-row .eyebrow").innerHTML = `<span class="sun-icon">${greetingInfo.icon}</span> ${weekdayNames[today.getDay()]}, ${today.getDate()} DE ${monthNames[today.getMonth()]}`;
const greetingHeadline = document.getElementById("greeting-headline");
if (greetingHeadline) {
  const firstName = greetingHeadline.dataset.firstName || "Visitante";
  greetingHeadline.innerHTML = `O que vamos aprender<br />hoje, ${escapeHtml(firstName)}?`;
}

const homeSearchInput = document.getElementById("home-search-input");
if (homeSearchInput) {
  const triggerHomeSearch = () => {
    const query = homeSearchInput.value.trim();
    if (!query) return;
    activeLessonQuery = query;
    const targetInput = document.getElementById("lesson-search-input");
    if (targetInput) targetInput.value = query;
    renderLessonList();
    showPage("trilhas");
  };
  homeSearchInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      triggerHomeSearch();
    }
  });
}

const headerAvatarBtn = document.getElementById("header-avatar");
if (headerAvatarBtn) {
  headerAvatarBtn.addEventListener("click", () => {
    renderAvatarOptions();
    avatarDialog.showModal();
  });
}

const quickEditNameBtn = document.getElementById("quick-edit-name");
if (quickEditNameBtn) {
  quickEditNameBtn.addEventListener("click", () => {
    nameDialog.showModal();
    profileNameInput.focus();
    profileNameInput.select();
  });
}

const notifToggle = document.getElementById("notif-toggle");
const notifPanel = document.getElementById("notif-panel");
const notifMarkRead = document.getElementById("notif-mark-read");
if (notifToggle && notifPanel) {
  notifToggle.addEventListener("click", (event) => {
    event.stopPropagation();
    const isHidden = notifPanel.hidden;
    notifPanel.hidden = !isHidden;
    notifToggle.setAttribute("aria-expanded", String(isHidden));
  });
  document.addEventListener("click", (event) => {
    if (!notifPanel.hidden && !event.target.closest(".notif-wrap")) {
      notifPanel.hidden = true;
      notifToggle.setAttribute("aria-expanded", "false");
    }
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !notifPanel.hidden) {
      notifPanel.hidden = true;
      notifToggle.setAttribute("aria-expanded", "false");
    }
  });
}
if (notifMarkRead) {
  notifMarkRead.addEventListener("click", () => {
    const ids = getNotifications().map((item) => item.id);
    saveReadNotifIds(ids);
    renderNotifications();
    showToast("Notificações marcadas como lidas.");
  });
}
renderCatalogCards(document.getElementById("track-grid"));
renderCatalogCards(document.getElementById("catalog-grid"));
renderCourseCards(document.getElementById("all-tracks-grid"), true);
renderLessonList();
const lessonSearchInput = document.getElementById("lesson-search-input");
lessonSearchInput.addEventListener("input", () => {
  activeLessonQuery = lessonSearchInput.value;
  renderLessonList();
});
renderProgress();
updateContinueCard();
const firstName = greetingHeadline?.dataset.firstName || "Visitante";
setByteMessage(`Oi, ${firstName}! Vamos dar mais um passo na sua jornada de programação?`);
document.getElementById("byte-tip-button").addEventListener("click", () => {
  setByteMessage(byteTips[byteTipIndex % byteTips.length]);
  byteTipIndex += 1;
});
document.getElementById("byte-recommend-button").addEventListener("click", () => {
  updateContinueCard();
  const recommendedLesson = document.querySelector(".continue-copy [data-lesson]");
  if (!recommendedLesson) {
    setByteMessage("Você concluiu todas as lições disponíveis. Explore uma nova trilha!");
    return;
  }
  setByteMessage("Separei uma aula para você continuar sua jornada. Vamos nessa?");
  recommendedLesson.click();
});
document.getElementById("ranking-opt-in").addEventListener("change", (event) => {
  saveRankingPreference(event.currentTarget.checked);
});
loadRanking(true);
const themeStorageKey = "mimo-theme";
const themeToggle = document.getElementById("toggle-tema");
const themeColor = document.querySelector('meta[name="theme-color"]');

function getPreferredTheme() {
  try {
    const savedTheme = localStorage.getItem(themeStorageKey);
    if (savedTheme === "light" || savedTheme === "dark") return savedTheme;
  } catch (error) {
    console.error("Não foi possível ler a preferência de tema salva.", error);
  }
  return "dark";
}

function applyTheme(theme, persist = false) {
  document.documentElement.dataset.theme = theme;
  const nextThemeLabel = theme === "dark" ? "claro" : "escuro";
  themeToggle.textContent = theme === "dark" ? "☀" : "☾";
  themeToggle.setAttribute("aria-label", `Ativar tema ${nextThemeLabel}`);
  themeToggle.title = `Ativar tema ${nextThemeLabel}`;
  themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
  themeColor.content = theme === "dark" ? "#17141e" : "#f6f4fb";

  if (!persist) return;
  try {
    localStorage.setItem(themeStorageKey, theme);
  } catch (error) {
    console.error("Não foi possível salvar a preferência de tema.", error);
    showToast("O tema mudou, mas a preferência não pôde ser salva.");
  }
}

applyTheme(getPreferredTheme());
themeToggle.addEventListener("click", () => {
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme, true);
});

const profileNotice = new URLSearchParams(window.location.search);
if (profileNotice.has("nome_atualizado")) {
  showToast("Nome atualizado com sucesso!");
  window.history.replaceState({}, "", window.location.pathname);
} else if (profileNotice.has("erro_nome")) {
  showToast(profileNotice.get("erro_nome") === "token"
    ? "Sua sessão expirou. Atualize a página e tente novamente."
    : "Informe um nome com 2 a 60 caracteres.");
  window.history.replaceState({}, "", window.location.pathname);
}

const editorChallengeProgressKey = `startdev-editor-solved-v1:user-${document.body.dataset.userId}`;
let activeEditorMode = "htmlcss";
let activeEditorChallengeId = "free-html";
let lastEditorError = "";
let lastEditorOutput = [];
let customEditorProject = null;

function loadSolvedEditorChallenges() {
  try {
    const parsed = JSON.parse(localStorage.getItem(editorChallengeProgressKey) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function markEditorChallengeSolved(challengeId) {
  const solved = loadSolvedEditorChallenges();
  if (solved.includes(challengeId)) return false;
  solved.push(challengeId);
  try {
    localStorage.setItem(editorChallengeProgressKey, JSON.stringify(solved));
  } catch {}
  progress.xp += 30;
  progress.minutes += 5;
  saveProgress();
  renderProgress();
  if (rankingOptIn) syncRankingProgress();
  animateGamificationReward(30, false);
  return true;
}

const editorModeTabs = document.querySelectorAll("[data-editor-mode]");
const editorChallengeSelect = document.getElementById("editor-challenge-select");
const editorChallengeTitle = document.getElementById("editor-challenge-title");
const editorChallengeDesc = document.getElementById("editor-challenge-desc");
const editorPaneLabel = document.getElementById("editor-pane-label");
const editorHtmlCssInputs = document.getElementById("editor-htmlcss-inputs");
const editorHtmlInput = document.getElementById("editor-html-input");
const editorCssInput = document.getElementById("editor-css-input");
const editorSingleWrap = document.getElementById("editor-single-input-wrap");
const editorSingleLabel = document.getElementById("editor-single-label");
const editorCodeInput = document.getElementById("editor-code-input");
const editorPreview = document.getElementById("editor-preview");
const editorConsole = document.getElementById("editor-console");
const editorCheckBtn = document.getElementById("editor-check-btn");
const editorStatusBar = document.getElementById("editor-status-bar");
const editorAiBox = document.getElementById("editor-ai-box");

function getCurrentEditorChallenge() {
  if (customEditorProject && activeEditorChallengeId === "mini-project") {
    return customEditorProject;
  }
  return editorChallenges.find((c) => c.id === activeEditorChallengeId)
    || editorChallenges.find((c) => c.mode === activeEditorMode)
    || editorChallenges[0];
}

function populateEditorChallenges() {
  if (!editorChallengeSelect) return;
  const solved = loadSolvedEditorChallenges();
  const modeChallenges = editorChallenges.filter((c) => c.mode === activeEditorMode);
  const options = [];
  if (customEditorProject && customEditorProject.mode === activeEditorMode) {
    options.push(`<option value="mini-project">🚀 ${escapeHtml(customEditorProject.title)}</option>`);
  }
  modeChallenges.forEach((c) => {
    const badge = solved.includes(c.id) ? " ✓" : "";
    options.push(`<option value="${c.id}">${escapeHtml(c.title)}${badge}</option>`);
  });
  editorChallengeSelect.innerHTML = options.join("");
  if (options.some((opt) => opt.includes(`value="${activeEditorChallengeId}"`))) {
    editorChallengeSelect.value = activeEditorChallengeId;
  } else if (modeChallenges[0]) {
    activeEditorChallengeId = modeChallenges[0].id;
    editorChallengeSelect.value = activeEditorChallengeId;
  }
}

function loadSelectedEditorChallenge() {
  const ch = getCurrentEditorChallenge();
  if (!ch || !editorChallengeTitle) return;
  editorChallengeTitle.textContent = ch.title;
  editorChallengeDesc.textContent = ch.desc || ch.description || "";
  if (editorStatusBar) editorStatusBar.hidden = true;
  if (editorAiBox) editorAiBox.hidden = true;
  lastEditorError = "";

  const isHtmlCss = activeEditorMode === "htmlcss";
  editorHtmlCssInputs.hidden = !isHtmlCss;
  editorSingleWrap.hidden = isHtmlCss;
  editorPreview.hidden = !isHtmlCss;
  editorConsole.hidden = isHtmlCss;
  editorPaneLabel.textContent = isHtmlCss
    ? "CÓDIGO HTML & CSS"
    : activeEditorMode === "python"
      ? "CÓDIGO PYTHON"
      : "CÓDIGO JAVASCRIPT";
  if (editorSingleLabel) {
    editorSingleLabel.textContent = activeEditorMode === "python" ? "PYTHON" : "JAVASCRIPT";
  }
  if (isHtmlCss) {
    editorHtmlInput.value = ch.html || "";
    editorCssInput.value = ch.css || "";
  } else {
    editorCodeInput.value = ch.code || "";
  }
  if (editorCheckBtn) {
    editorCheckBtn.hidden = !ch.validate;
  }
  runCurrentEditorCode();
}

function runCurrentEditorCode() {
  if (!editorPreview || !editorConsole) return { ok: true, output: [] };
  lastEditorError = "";
  lastEditorOutput = [];
  if (editorAiBox) editorAiBox.hidden = true;

  if (activeEditorMode === "htmlcss") {
    const html = editorHtmlInput.value || "";
    const css = editorCssInput.value || "";
    editorPreview.srcdoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:system-ui,sans-serif;padding:16px;margin:0;color:#111827;}${css}</style></head><body>${html}</body></html>`;
    return { ok: true, output: [] };
  }

  const code = editorCodeInput.value || "";
  const result = activeEditorMode === "python" ? runPythonSnippet(code) : runJsSnippet(code);
  lastEditorOutput = Array.isArray(result.output) ? result.output : [];
  if (result.ok) {
    editorConsole.classList.remove("error");
    editorConsole.textContent = lastEditorOutput.length
      ? lastEditorOutput.join("\n")
      : "(Código executado sem saída no console.)";
  } else {
    lastEditorError = result.error || "Erro desconhecido";
    editorConsole.classList.add("error");
    const lines = [];
    if (lastEditorOutput.length) lines.push(...lastEditorOutput);
    lines.push(`Erro: ${lastEditorError}`);
    editorConsole.textContent = lines.join("\n");
  }
  return result;
}

function openProjectInEditor(project) {
  if (!project) return;
  activeEditorMode = project.mode || "htmlcss";
  customEditorProject = {
    id: "mini-project",
    mode: activeEditorMode,
    title: project.title,
    desc: project.desc,
    html: project.html || "",
    css: project.css || "",
    code: project.code || "",
    validate: null,
  };
  activeEditorChallengeId = "mini-project";
  editorModeTabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.editorMode === activeEditorMode));
  populateEditorChallenges();
  loadSelectedEditorChallenge();
  showPage("editor");
  showToast(`Projeto "${project.title}" aberto no editor!`);
}

if (editorChallengeSelect) {
  editorModeTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeEditorMode = tab.dataset.editorMode;
      editorModeTabs.forEach((t) => t.classList.toggle("active", t === tab));
      populateEditorChallenges();
      loadSelectedEditorChallenge();
    });
  });

  editorChallengeSelect.addEventListener("change", () => {
    activeEditorChallengeId = editorChallengeSelect.value;
    loadSelectedEditorChallenge();
  });

  document.getElementById("editor-run-btn")?.addEventListener("click", runCurrentEditorCode);
  document.getElementById("editor-reset-btn")?.addEventListener("click", loadSelectedEditorChallenge);

  let htmlPreviewTimer;
  const scheduleHtmlPreview = () => {
    if (activeEditorMode !== "htmlcss") return;
    window.clearTimeout(htmlPreviewTimer);
    htmlPreviewTimer = window.setTimeout(runCurrentEditorCode, 250);
  };
  editorHtmlInput?.addEventListener("input", scheduleHtmlPreview);
  editorCssInput?.addEventListener("input", scheduleHtmlPreview);

  editorCheckBtn?.addEventListener("click", () => {
    const ch = getCurrentEditorChallenge();
    if (!ch || typeof ch.validate !== "function" || !editorStatusBar) return;
    const execResult = runCurrentEditorCode();
    if (activeEditorMode !== "htmlcss" && execResult && !execResult.ok) {
      editorStatusBar.hidden = false;
      editorStatusBar.className = "editor-status-bar fail";
      editorStatusBar.textContent = `✗ Corrija o erro antes de validar: ${execResult.error || "Erro de execução"}`;
      return;
    }
    const res = activeEditorMode === "htmlcss"
      ? ch.validate(editorHtmlInput.value, editorCssInput.value)
      : ch.validate(editorCodeInput.value, lastEditorOutput);
    const feedbackText = res.msg || res.message || "Verificação concluída.";
    editorStatusBar.hidden = false;
    editorStatusBar.className = `editor-status-bar ${res.ok ? "pass" : "fail"}`;
    if (res.ok) {
      const gained = markEditorChallengeSolved(ch.id);
      editorStatusBar.textContent = gained
        ? `✓ ${feedbackText} (+30 XP bônus!)`
        : `✓ ${feedbackText}`;
      populateEditorChallenges();
    } else {
      lastEditorError = feedbackText;
      editorStatusBar.textContent = `✗ ${feedbackText}`;
    }
  });

  document.getElementById("editor-ai-explain-btn")?.addEventListener("click", () => {
    if (!editorAiBox) return;
    const code = activeEditorMode === "htmlcss"
      ? `${editorHtmlInput.value}\n${editorCssInput.value}`
      : editorCodeInput.value;
    editorAiBox.hidden = false;
    editorAiBox.innerHTML = `<strong>🤖 Explicação do Byte</strong><p style="margin:6px 0 0;">${escapeHtml(explainCodeError(activeEditorMode, code, lastEditorError))}</p>`;
  });

  populateEditorChallenges();
  loadSelectedEditorChallenge();
}

const guideTabs = document.querySelectorAll("[data-guide-tab]");
const guideSearchInput = document.getElementById("guide-search-input");
let activeGuideTab = "glossario";

function renderGuideViews() {
  const query = (guideSearchInput?.value || "").trim().toLowerCase();
  const glossaryGrid = document.getElementById("glossary-grid");
  const cheatGrid = document.getElementById("cheat-grid");
  const savedNotesGrid = document.getElementById("saved-notes-grid");
  const favoritesList = document.getElementById("favorites-list");

  if (glossaryGrid) {
    const items = glossaryTerms.filter(
      (item) => !query || item.term.toLowerCase().includes(query) || item.desc.toLowerCase().includes(query) || item.tag.toLowerCase().includes(query),
    );
    glossaryGrid.innerHTML = items.length
      ? items.map((item) => `
          <article class="glossary-card">
            <span class="glossary-tag">${escapeHtml(item.tag)}</span>
            <h3>${escapeHtml(item.term)}</h3>
            <p>${escapeHtml(item.desc)}</p>
          </article>
        `).join("")
      : `<p class="welcome-subtitle">Nenhum termo encontrado para "${escapeHtml(query)}".</p>`;
  }

  if (cheatGrid) {
    const items = cheatSheets.filter(
      (item) => !query || item.title.toLowerCase().includes(query) || item.code.toLowerCase().includes(query),
    );
    cheatGrid.innerHTML = items.length
      ? items.map((item) => {
          const originalIndex = cheatSheets.indexOf(item);
          return `
            <article class="cheat-card">
              <div class="cheat-card-head">
                <h3>${escapeHtml(item.title)}</h3>
                <button type="button" class="copy-cheat-btn" data-copy-cheat="${originalIndex}">Copiar</button>
              </div>
              <pre class="cheat-code">${escapeHtml(item.code)}</pre>
            </article>
          `;
        }).join("")
      : `<p class="welcome-subtitle">Nenhum resumo encontrado.</p>`;
  }

  if (savedNotesGrid) {
    const notesMap = loadLessonNotes(document.body.dataset.userId);
    const entries = Object.entries(notesMap).filter(([lessonId, text]) => {
      if (!text || !text.trim()) return false;
      if (!query) return true;
      const lesson = lessons.find((l) => l.id === lessonId);
      const title = lesson ? lesson.title : lessonId;
      return title.toLowerCase().includes(query) || text.toLowerCase().includes(query);
    });
    savedNotesGrid.innerHTML = entries.length
      ? entries.map(([lessonId, text]) => {
          const lesson = lessons.find((l) => l.id === lessonId);
          const course = lesson ? courses.find((c) => c.id === lesson.course) : null;
          return `
            <article class="saved-note-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
                <strong>${escapeHtml(course ? `${course.name} · ${lesson.title}` : lessonId)}</strong>
                ${lesson ? `<button type="button" class="copy-cheat-btn" data-lesson="${lesson.id}">Abrir aula</button>` : ""}
              </div>
              <p class="saved-note-body">${escapeHtml(text)}</p>
            </article>
          `;
        }).join("")
      : `<p class="welcome-subtitle">Você ainda não salvou anotações nas lições. Abra qualquer aula e clique em "Minhas anotações".</p>`;
  }

  if (favoritesList) {
    const favIds = loadFavorites(document.body.dataset.userId);
    const favLessons = favIds
      .map((id) => lessons.find((l) => l.id === id))
      .filter((l) => l && (!query || l.title.toLowerCase().includes(query) || l.course.toLowerCase().includes(query)));
    favoritesList.innerHTML = favLessons.length
      ? favLessons.map((lesson) => {
          const course = courses.find((c) => c.id === lesson.course);
          return `
            <article class="lesson-row">
              <span class="lesson-number">★</span>
              <div class="lesson-row-copy">
                <strong>${escapeHtml(lesson.title)}</strong>
                <span>${escapeHtml(course ? course.name : lesson.course)} · Fase ${lesson.number} · ${escapeHtml(lesson.prompt)}</span>
              </div>
              <button type="button" class="fav-star-btn active" data-toggle-fav="${lesson.id}" aria-label="Remover favorito">★</button>
              <button type="button" class="button button-dark" data-lesson="${lesson.id}">Abrir ↗</button>
            </article>
          `;
        }).join("")
      : `<p class="welcome-subtitle">Marque lições com ☆ para encontrá-las rapidamente aqui.</p>`;
  }

  renderFlashcards(query);
}

let activeFlashcardIndex = 0;
let flashcardRevealed = false;

function renderFlashcards(query = "") {
  const stage = document.getElementById("flashcards-stage");
  if (!stage) return;

  const mastered = loadMasteredFlashcards(document.body.dataset.userId);
  const deck = flashcardsDeck.filter(
    (card) => !query || card.track.toLowerCase().includes(query) || card.q.toLowerCase().includes(query) || card.a.toLowerCase().includes(query),
  );
  if (!deck.length) {
    stage.innerHTML = `<p class="welcome-subtitle">Nenhum flashcard encontrado para "${escapeHtml(query)}".</p>`;
    return;
  }

  if (activeFlashcardIndex >= deck.length) activeFlashcardIndex = 0;
  const card = deck[activeFlashcardIndex];
  const isMastered = mastered.includes(card.id);

  stage.innerHTML = `
    <div class="flashcard-deck-bar">
      <span class="glossary-tag">${mastered.length}/${flashcardsDeck.length} dominados</span>
      <span style="font-size: 12px; color: #756d88;">Cartão ${activeFlashcardIndex + 1} de ${deck.length}</span>
    </div>
    <article class="flashcard-stage">
      <span class="glossary-tag">${escapeHtml(card.track)}${isMastered ? " · Dominado ✓" : ""}</span>
      <h3 class="flashcard-question">${escapeHtml(card.q)}</h3>
      ${flashcardRevealed ? `<div class="flashcard-answer-box">${escapeHtml(card.a)}</div>` : ""}
      <div class="flashcard-controls">
        ${!flashcardRevealed
          ? `<button type="button" class="button button-dark" id="fc-reveal-btn">Mostrar resposta</button>`
          : `
            <button type="button" class="copy-cheat-btn" id="fc-later-btn">↻ Praticar depois</button>
            <button type="button" class="button button-dark" id="fc-master-btn">✓ Já sei (+5 XP)</button>
          `}
        <button type="button" class="copy-cheat-btn" id="fc-next-btn">Próximo →</button>
      </div>
    </article>
  `;

  document.getElementById("fc-reveal-btn")?.addEventListener("click", () => {
    flashcardRevealed = true;
    renderFlashcards(query);
  });
  document.getElementById("fc-later-btn")?.addEventListener("click", () => {
    flashcardRevealed = false;
    activeFlashcardIndex = (activeFlashcardIndex + 1) % deck.length;
    renderFlashcards(query);
  });
  document.getElementById("fc-next-btn")?.addEventListener("click", () => {
    flashcardRevealed = false;
    activeFlashcardIndex = (activeFlashcardIndex + 1) % deck.length;
    renderFlashcards(query);
  });
  document.getElementById("fc-master-btn")?.addEventListener("click", () => {
    const gained = markFlashcardMastered(document.body.dataset.userId, card.id);
    if (gained) {
      progress.xp += 5;
      saveProgress();
      renderProgress();
      if (rankingOptIn) syncRankingProgress();
      showToast("Flashcard dominado! +5 XP");
    } else {
      showToast("Cartão revisado!");
    }
    flashcardRevealed = false;
    activeFlashcardIndex = (activeFlashcardIndex + 1) % deck.length;
    renderFlashcards(query);
  });
}

if (guideTabs.length) {
  guideTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeGuideTab = tab.dataset.guideTab;
      guideTabs.forEach((t) => t.classList.toggle("active", t === tab));
      document.querySelectorAll('[id^="guide-panel-"]').forEach((panel) => {
        panel.classList.toggle("active", panel.id === `guide-panel-${activeGuideTab}`);
      });
    });
  });

  guideSearchInput?.addEventListener("input", renderGuideViews);

  document.getElementById("cheat-grid")?.addEventListener("click", async (event) => {
    const btn = event.target.closest("[data-copy-cheat]");
    if (!btn) return;
    const item = cheatSheets[Number(btn.dataset.copyCheat)];
    if (!item) return;
    try {
      await navigator.clipboard.writeText(item.code);
      showToast(`"${item.title}" copiado!`);
    } catch {
      showToast("Selecione e copie o trecho manualmente.");
    }
  });

  renderGuideViews();
}

const detailsDialog = document.getElementById("details-dialog");
const detailsForm = document.getElementById("details-form");
document.getElementById("edit-profile-details")?.addEventListener("click", () => detailsDialog?.showModal());
document.getElementById("close-details-dialog")?.addEventListener("click", () => detailsDialog?.close());
detailsDialog?.addEventListener("click", (event) => {
  if (event.target === event.currentTarget) detailsDialog.close();
});
detailsForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  try {
    const res = await fetch(detailsForm.action, {
      method: "POST",
      headers: { "X-Requested-With": "fetch" },
      body: new FormData(detailsForm),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast(data.error || "Não foi possível salvar os detalhes.");
      return;
    }
    const bioDisplay = document.getElementById("profile-bio-display");
    if (bioDisplay) {
      bioDisplay.textContent = data.bio || "Adicione uma bio curta contando seus objetivos com programação.";
    }
    const linksDisplay = document.getElementById("profile-links-display");
    if (linksDisplay) {
      const pills = [];
      if (data.github_url) {
        pills.push(`<a class="profile-social-pill" href="${escapeHtml(data.github_url)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>`);
      }
      if (data.instagram_url) {
        pills.push(`<a class="profile-social-pill" href="${escapeHtml(data.instagram_url)}" target="_blank" rel="noopener noreferrer">Instagram ↗</a>`);
      }
      pills.push(`<button type="button" class="welcome-edit-link" id="edit-profile-details">Editar bio e links</button>`);
      linksDisplay.innerHTML = pills.join("");
      document.getElementById("edit-profile-details")?.addEventListener("click", () => detailsDialog.showModal());
    }
    detailsDialog.close();
    showToast("Bio e links atualizados!");
  } catch {
    showToast("Erro de conexão ao salvar perfil.");
  }
});

const reminderStorageKey = `startdev-reminder-v1:user-${document.body.dataset.userId}`;
const reminderEnabledEl = document.getElementById("reminder-enabled");
const reminderTimeEl = document.getElementById("reminder-time");
if (reminderEnabledEl && reminderTimeEl) {
  try {
    const savedReminder = JSON.parse(localStorage.getItem(reminderStorageKey) || "null");
    if (savedReminder) {
      reminderEnabledEl.checked = Boolean(savedReminder.enabled);
      if (savedReminder.time) reminderTimeEl.value = savedReminder.time;
    }
  } catch {}
  const saveReminder = async () => {
    const enabled = reminderEnabledEl.checked;
    const time = reminderTimeEl.value || "19:00";
    if (enabled && "Notification" in window && Notification.permission === "default") {
      try { await Notification.requestPermission(); } catch {}
    }
    try {
      localStorage.setItem(reminderStorageKey, JSON.stringify({ enabled, time }));
    } catch {}
    showToast(enabled ? `Lembrete diário ativado para ${time}!` : "Lembrete diário desativado.");
  };
  reminderEnabledEl.addEventListener("change", saveReminder);
  reminderTimeEl.addEventListener("change", () => {
    if (reminderEnabledEl.checked) saveReminder();
  });

  window.setInterval(() => {
    if (!reminderEnabledEl.checked) return;
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const todayKey = dayKey(now);
    const sentKey = `startdev-reminder-sent-v1:user-${document.body.dataset.userId}`;
    if (hhmm === reminderTimeEl.value && localStorage.getItem(sentKey) !== todayKey) {
      localStorage.setItem(sentKey, todayKey);
      showToast("Hora da sua prática diária no Start.dev! 🚀");
      if ("Notification" in window && Notification.permission === "granted") {
        try {
          new Notification("Start.dev · Hora de estudar!", {
            body: "Mantenha sua sequência ativa completando uma lição rápida agora.",
          });
        } catch {}
      }
    }
  }, 30000);
}

const focusDisplay = document.getElementById("focus-timer-display");
const focusToggleBtn = document.getElementById("focus-toggle-btn");
const focusResetBtn = document.getElementById("focus-reset-btn");
const focusPresetSelect = document.getElementById("focus-preset-select");
if (focusDisplay && focusToggleBtn && focusResetBtn && focusPresetSelect) {
  let focusMinutes = Number(focusPresetSelect.value) || 25;
  let focusSecondsLeft = focusMinutes * 60;
  let focusInterval = null;

  const updateFocusDisplay = () => {
    const mins = Math.floor(focusSecondsLeft / 60);
    const secs = focusSecondsLeft % 60;
    focusDisplay.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const stopFocusTimer = () => {
    if (focusInterval) {
      window.clearInterval(focusInterval);
      focusInterval = null;
    }
    focusToggleBtn.textContent = "▶ Iniciar foco";
  };

  focusPresetSelect.addEventListener("change", () => {
    stopFocusTimer();
    focusMinutes = Number(focusPresetSelect.value) || 25;
    focusSecondsLeft = focusMinutes * 60;
    updateFocusDisplay();
  });

  focusResetBtn.addEventListener("click", () => {
    stopFocusTimer();
    focusSecondsLeft = focusMinutes * 60;
    updateFocusDisplay();
  });

  focusToggleBtn.addEventListener("click", () => {
    if (focusInterval) {
      stopFocusTimer();
      return;
    }
    focusToggleBtn.textContent = "⏸ Pausar";
    focusInterval = window.setInterval(() => {
      focusSecondsLeft -= 1;
      updateFocusDisplay();
      if (focusSecondsLeft <= 0) {
        stopFocusTimer();
        const today = dayKey(new Date());
        progress.minutes += focusMinutes;
        progress.xp += 15;
        progress.weekly[today] = (progress.weekly[today] || 0) + focusMinutes;
        saveProgress();
        renderProgress();
        if (rankingOptIn) syncRankingProgress();
        animateGamificationReward(15, false);
        showToast(`Sessão de ${focusMinutes} min concluída! +15 XP`);
        focusSecondsLeft = focusMinutes * 60;
        updateFocusDisplay();
      }
    }, 1000);
  });

  updateFocusDisplay();
}

function populateCertCourses() {
  const select = document.getElementById("cert-course-select");
  if (!select) return;
  const completedCourses = courses.filter((course) => {
    const doneCount = lessons.filter((l) => l.course === course.id && progress.completed.includes(l.id)).length;
    return doneCount >= course.count;
  });
  const list = completedCourses.length ? completedCourses : courses;
  select.innerHTML = list.map((course) => {
    const isDone = completedCourses.some((c) => c.id === course.id);
    return `<option value="${course.id}">${escapeHtml(course.name)}${isDone ? " (Concluída ✓)" : " (Prévia)"}</option>`;
  }).join("");
}

populateCertCourses();
const certDialog = document.getElementById("cert-dialog");
const certCanvas = document.getElementById("cert-canvas");
document.getElementById("open-cert-modal")?.addEventListener("click", () => {
  const select = document.getElementById("cert-course-select");
  const course = courses.find((c) => c.id === select?.value) || courses[0];
  if (certCanvas) {
    renderCertificateToCanvas(certCanvas, {
      userName: greetingHeadline?.dataset.userName || greetingHeadline?.dataset.firstName || "Estudante",
      courseName: course.name,
      dateText: new Date().toLocaleDateString("pt-BR"),
      totalXp: progress.xp,
    });
  }
  certDialog?.showModal();
});
document.getElementById("close-cert-dialog")?.addEventListener("click", () => certDialog?.close());
certDialog?.addEventListener("click", (event) => {
  if (event.target === event.currentTarget) certDialog.close();
});
document.getElementById("download-cert-png")?.addEventListener("click", () => {
  if (!certCanvas) return;
  const link = document.createElement("a");
  link.download = "certificado-startdev.png";
  link.href = certCanvas.toDataURL("image/png");
  link.click();
});
document.getElementById("print-cert-pdf")?.addEventListener("click", () => {
  if (!certCanvas) return;
  const win = window.open("", "_blank");
  if (!win) {
    showToast("Permita pop-ups para salvar o certificado em PDF.");
    return;
  }
  win.document.write(`<!DOCTYPE html><html><head><title>Certificado Start.dev</title></head><body style="margin:0;display:flex;justify-content:center;align-items:center;min-height:100vh;"><img src="${certCanvas.toDataURL("image/png")}" style="max-width:100%;height:auto;" onload="window.print()" /></body></html>`);
  win.document.close();
});

if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  let eyeFrame = null;
  let pointerX = 0;
  let pointerY = 0;

  const updateByteEyes = () => {
    eyeFrame = null;
    document.querySelectorAll(".mascot-visor").forEach((visor) => {
      const mascotRoot = visor.closest(".duo-mascot");
      if (mascotRoot && (mascotRoot.classList.contains("byte-happy") || mascotRoot.classList.contains("byte-sad"))) {
        visor.style.setProperty("--eye-x", "0px");
        visor.style.setProperty("--eye-y", "0px");
        return;
      }
      const rect = visor.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = pointerX - cx;
      const dy = pointerY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const factor = Math.min(1, dist / 220);
      const eyeX = ((dx / dist) * 6.5 * factor).toFixed(2);
      const eyeY = ((dy / dist) * 4.2 * factor).toFixed(2);
      visor.style.setProperty("--eye-x", `${eyeX}px`);
      visor.style.setProperty("--eye-y", `${eyeY}px`);

      const head = visor.closest(".mascot-head");
      if (head) {
        head.style.setProperty("--head-x", `${((dx / dist) * 2.2 * factor).toFixed(2)}px`);
        head.style.setProperty("--head-y", `${((dy / dist) * 1.5 * factor).toFixed(2)}px`);
      }
    });
  };

  window.addEventListener("pointermove", (event) => {
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (!eyeFrame) eyeFrame = window.requestAnimationFrame(updateByteEyes);
  }, { passive: true });

  document.addEventListener("mouseleave", () => {
    document.querySelectorAll(".mascot-visor").forEach((visor) => {
      visor.style.setProperty("--eye-x", "0px");
      visor.style.setProperty("--eye-y", "0px");
      const head = visor.closest(".mascot-head");
      if (head) {
        head.style.setProperty("--head-x", "0px");
        head.style.setProperty("--head-y", "0px");
      }
    });
  });
}

window.dispatchEvent(new Event("startdev:ready"));
