#!/usr/bin/env python3
"""Valida as páginas do site: estrutura, conteúdo mínimo, código e links.

    python ferramentas/validar_site.py            # valida tudo
    python ferramentas/validar_site.py dia-03     # valida só um dia

Sai com código 1 se houver ERRO. Avisos (AVISO) não derrubam a validação.
Só usa a biblioteca padrão.
"""
from __future__ import annotations

import ast
import html
import re
import sys
from collections import Counter, defaultdict
from html.parser import HTMLParser
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}

SECOES_DIA = ["objetivo", "agenda", "teoria", "exemplos", "pratica", "exercicios",
              "armadilhas", "entrevista", "entrega", "recursos"]

# Prefixos de URL externa permitidos (lista segura do contrato do material)
URLS_OK = [
    "https://platform.claude.com", "https://github.com/anthropics/anthropic-sdk-python",
    "https://www.anthropic.com/engineering/building-effective-agents",
    "https://www.anthropic.com/engineering/writing-tools-for-agents",
    "https://www.anthropic.com/news/contextual-retrieval",
    "https://modelcontextprotocol.io", "https://py.sdk.modelcontextprotocol.io",
    "https://docs.astral.sh/uv/", "https://fastapi.tiangolo.com", "https://docs.pydantic.dev",
    "https://docs.pytest.org", "https://docs.docker.com", "https://missing.csail.mit.edu",
    "https://www.exercism.org", "https://github.com/qdrant/fastembed", "https://github.com/pgvector/pgvector",
    "https://scikit-learn.org/stable/", "https://pandas.pydata.org/docs/", "https://docs.ragas.io",
    "https://cloud.google.com/bigquery/docs", "https://cloud.google.com/run/docs",
    "https://cloud.google.com/architecture/framework", "https://cloud.google.com/secret-manager/docs",
    "https://owasp.org/www-project-top-10-for-large-language-model-applications/",
    "https://c4model.com", "https://adr.github.io", "https://artificialintelligenceact.eu",
    "https://digital-strategy.ec.europa.eu/en/policies/regulatory-framework-ai",
    "https://www.nist.gov/itl/ai-risk-management-framework", "https://gdpr.eu",
    "https://developers.google.com/machine-learning/crash-course", "https://www.3blue1brown.com",
    "https://langfuse.com/docs", "https://opentelemetry.io/docs/", "https://github.com/features/actions",
    "https://astral.sh/uv/install.ps1",
    "https://www.python.org/downloads/", "https://git-scm.com/downloads", "https://code.visualstudio.com",
    "https://www.docker.com/products/docker-desktop/", "https://cloud.google.com/sdk/docs/install",
    "https://console.cloud.google.com", "https://cloud.google.com/billing/docs/how-to/budgets",
    "https://cloud.google.com/bigquery/docs/custom-quotas", "https://cloud.google.com/bigquery/docs/sandbox",
    "https://nodejs.org",
]

# Termos que nunca devem aparecer no site (dados pessoais, empregadores, clientes).
# A lista fica em ferramentas/termos_privados.txt (um termo por linha), arquivo LOCAL e ignorado pelo git,
# justamente para a própria lista não vazar num repositório público. Sem o arquivo, a checagem é pulada.
_ARQ_TERMOS = Path(__file__).with_name("termos_privados.txt")
PROIBIDOS_PESSOAIS = ([l.strip() for l in _ARQ_TERMOS.read_text(encoding="utf-8").splitlines()
                       if l.strip() and not l.lstrip().startswith("#")] if _ARQ_TERMOS.exists() else [])
# O repositório é público: menções geográficas gerais são aceitáveis (GDPR/EU AI Act), mas revise.
REVISAR_PESSOAIS = ["Irlanda", "Ireland"]

MODELOS_OK = {"claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5", "claude-fable-5-2",
              "claude-sonnet-5", "claude-opus-5", "claude-opus-4-8", "claude-mythos-5-2"}


class Pagina(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.erros: list[str] = []
        self.avisos: list[str] = []
        self.pilha: list[tuple[str, int]] = []
        self.ids: list[str] = []
        self.hrefs: list[str] = []
        self.srcs: list[str] = []
        self.body: dict[str, str] = {}
        self.secao_atual = ""
        self.secoes: list[str] = []
        self.checks_por_secao: Counter = Counter()
        self.check_ids: list[str] = []
        self.codigos: list[tuple[str, str, str]] = []   # (linguagem, arquivo, texto)
        self.quizzes: list[dict] = []
        self.exercicios: list[dict] = []
        self.armadilhas_por_secao: Counter = Counter()
        self.h3_por_secao: Counter = Counter()
        self.palavras_por_secao: Counter = Counter()
        self.tags_proibidas: list[str] = []
        self._quiz: dict | None = None
        self._ex: dict | None = None
        self._code: dict | None = None
        self._fig_arquivo = ""
        self.texto_total = ""

    # ---- helpers
    def _pos(self) -> str:
        l, c = self.getpos()
        return f"linha {l}"

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        a = {k: (v or "") for k, v in attrs}
        classes = a.get("class", "").split()
        if tag not in VOID:
            self.pilha.append((tag, self.getpos()[0]))
        if a.get("id"):
            self.ids.append(a["id"])
        if tag == "a" and a.get("href"):
            self.hrefs.append(a["href"])
        if tag in ("link", "script") and (a.get("href") or a.get("src")):
            self.srcs.append(a.get("href") or a.get("src"))
        if tag in ("script", "style") and (a.get("src") is None):
            self.tags_proibidas.append(f"<{tag}> inline ({self._pos()})")
        if tag == "body":
            self.body = {k: v for k, v in a.items() if k.startswith("data-")}
        if tag == "section" and "secao" in classes:
            self.secao_atual = a.get("id", "")
            self.secoes.append(self.secao_atual)
        if tag == "h3" and self.secao_atual:
            self.h3_por_secao[self.secao_atual] += 1
        if tag == "input" and a.get("type") == "checkbox" and "data-progress" in a:
            self.checks_por_secao[self.secao_atual] += 1
            self.check_ids.append(a.get("id", ""))
            if self._ex is not None:
                self._ex["checks"].append(a.get("id", ""))
        if tag == "details" and "armadilha" in classes:
            self.armadilhas_por_secao[self.secao_atual] += 1
        if tag == "div" and "quiz" in classes:
            self._quiz = {"id": a.get("id", ""), "opcoes": 0, "corretas": 0, "idx_correta": -1,
                          "explicacao": False, "linha": self.getpos()[0]}
        if self._quiz is not None and tag == "button" and "opcao" in classes:
            if "data-correta" in a:
                self._quiz["corretas"] += 1
                self._quiz["idx_correta"] = self._quiz["opcoes"]
            self._quiz["opcoes"] += 1
        if self._quiz is not None and tag == "div" and "explicacao" in classes:
            self._quiz["explicacao"] = True
        if tag == "article" and "exercicio" in classes:
            self._ex = {"id": a.get("id", ""), "solucao": False, "nivel": "", "checks": [], "linha": self.getpos()[0]}
        if self._ex is not None and tag == "details" and "solucao" in classes:
            self._ex["solucao"] = True
        if self._ex is not None and tag == "span" and "nivel" in classes:
            self._ex["nivel"] = next((c for c in classes if c != "nivel"), "")
        if tag == "figure" and "codigo" in classes:
            self._fig_arquivo = a.get("data-arquivo", "")
        if tag == "code" and any(t == "pre" for t, _ in self.pilha):  # só blocos (pre>code); <code> inline é prosa
            m = re.search(r"language-(\w+)", a.get("class", ""))
            self._code = {"lang": (m.group(1) if m else ""), "texto": [], "arquivo": self._fig_arquivo}

    def handle_endtag(self, tag: str) -> None:
        if tag in VOID:
            return
        if not self.pilha:
            self.erros.append(f"</{tag}> sem abertura ({self._pos()})")
            return
        topo, linha = self.pilha[-1]
        if topo == tag:
            self.pilha.pop()
        else:
            # tenta recuperar: procura a abertura mais acima
            idxs = [i for i, (t, _) in enumerate(self.pilha) if t == tag]
            if idxs:
                perdidos = self.pilha[idxs[-1] + 1:]
                self.erros.append(f"<{perdidos[0][0]}> aberta na linha {perdidos[0][1]} não foi fechada antes de </{tag}> ({self._pos()})")
                del self.pilha[idxs[-1]:]
            else:
                self.erros.append(f"</{tag}> sem abertura correspondente ({self._pos()})")
        if tag == "code" and self._code is not None:
            self.codigos.append((self._code["lang"], self._code["arquivo"], "".join(self._code["texto"])))
            self._code = None
        if tag == "figure":
            self._fig_arquivo = ""
        if tag == "article" and self._ex is not None:
            self.exercicios.append(self._ex)
            self._ex = None

    def handle_data(self, data: str) -> None:
        if self._code is not None:
            self._code["texto"].append(data)
        elif self.secao_atual:
            self.palavras_por_secao[self.secao_atual] += len(data.split())
        self.texto_total += data

    # quiz é finalizado quando começa o próximo ou a seção acaba; simplificamos fechando em handle_startag
    def finalizar(self) -> None:
        if self.pilha:
            for tag, linha in self.pilha:
                self.erros.append(f"<{tag}> aberta na linha {linha} nunca foi fechada")


def coletar_quizzes(texto: str) -> list[dict]:
    """Segunda passada simples só para os quizzes (blocos <div class="quiz" ...>...</div>)."""
    quizzes = []
    for m in re.finditer(r'<div class="quiz"[^>]*id="([^"]*)"[^>]*>(.*?)</div>\s*(?=<div class="quiz"|<h3|<article|</section|<p|<aside|<ul)',
                         texto, flags=re.S):
        corpo = m.group(2)
        opcoes = re.findall(r"<button class=\"opcao\"[^>]*>", corpo)
        idx = next((i for i, o in enumerate(opcoes) if "data-correta" in o), -1)
        quizzes.append({"id": m.group(1), "opcoes": len(opcoes),
                        "corretas": sum("data-correta" in o for o in opcoes),
                        "idx": idx, "explicacao": 'class="explicacao"' in corpo})
    return quizzes


def eh_dia(nome: str) -> bool:
    return bool(re.fullmatch(r"dia-\d{2}", nome))


def validar(arq: Path, todos: set[str]) -> tuple[list[str], list[str], dict]:
    texto = arq.read_text(encoding="utf-8")
    nome = arq.stem
    p = Pagina()
    p.feed(texto)
    p.finalizar()
    erros = list(p.erros)
    avisos = list(p.avisos)
    metricas: dict = {}

    # ids duplicados
    for i, n in Counter(p.ids).items():
        if n > 1:
            erros.append(f"id duplicado: {i} (x{n})")

    # tags proibidas
    if eh_dia(nome):
        for t in p.tags_proibidas:
            erros.append(f"não é permitido {t}")

    # links
    for href in p.hrefs:
        if href.startswith("http"):
            if not any(href.startswith(u) for u in URLS_OK):
                erros.append(f"URL fora da lista segura: {href}")
        elif href.startswith("#"):
            if href[1:] not in p.ids:
                erros.append(f"âncora inexistente: {href}")
        elif href.startswith("mailto:"):
            continue
        else:
            alvo = href.split("#")[0]
            if alvo and not (RAIZ / alvo).exists():
                erros.append(f"link interno quebrado: {href}")
            elif "#" in href and alvo.endswith(".html") and (RAIZ / alvo).exists():
                ancora = href.split("#", 1)[1]
                if ancora and f'id="{ancora}"' not in (RAIZ / alvo).read_text(encoding="utf-8"):
                    avisos.append(f"âncora não encontrada em {alvo}: #{ancora}")
    for src in p.srcs:
        if not src.startswith("http") and not (RAIZ / src).exists() and not src.endswith("manifesto.js"):
            erros.append(f"arquivo referenciado não existe: {src}")

    # dados pessoais
    for termo in PROIBIDOS_PESSOAIS:
        if re.search(rf"\b{re.escape(termo)}\b", p.texto_total):
            erros.append(f"termo pessoal/proibido no texto: {termo}")
    for termo in REVISAR_PESSOAIS:
        if re.search(rf"\b{re.escape(termo)}\b", p.texto_total):
            avisos.append(f"menção a '{termo}': confirme que é genérica (regulação/mercado) e não sobre o aluno")

    # blocos de código
    py_ok = py_total = 0
    for i, (lang, arquivo, codigo) in enumerate(p.codigos, 1):
        if lang == "python":
            py_total += 1
            try:
                ast.parse(codigo)
                py_ok += 1
            except SyntaxError as e:
                erros.append(f"Python inválido no bloco #{i} ({arquivo or 'sem arquivo'}), linha {e.lineno}: {e.msg}")
        # APIs proibidas / suspeitas
        if re.search(r"\btemperature\s*=", codigo) and "softmax" not in codigo.lower() and "simul" not in codigo.lower():
            erros.append(f"bloco #{i}: usa temperature= (400 nos modelos atuais)")
        if re.search(r"\btop_[pk]\s*=", codigo):
            erros.append(f"bloco #{i}: usa top_p/top_k (removidos)")
        if re.search(r"tool_choice\s*=\s*\{[^}]*\"type\"\s*:\s*\"(any|tool)\"", codigo) or re.search(r"tool_choice[^\n]*['\"](any|tool)['\"]", codigo):
            if "400" not in codigo and "ERRADO" not in codigo.upper():
                erros.append(f"bloco #{i}: tool_choice forçado (400 nos modelos 5.5)")
        if "budget_tokens" in codigo and "ERRADO" not in codigo.upper():
            erros.append(f"bloco #{i}: budget_tokens (removido)")
        if re.search(r"thinking\s*=\s*\{[^}]*disabled", codigo):
            erros.append(f"bloco #{i}: thinking disabled (400 no Opus 5.5)")
        if "mcp.server.fastmcp" in codigo and "ERRADO" not in codigo.upper() and "antigo" not in codigo.lower() and "v1" not in codigo.lower():
            avisos.append(f"bloco #{i}: import de FastMCP (rename para MCPServer na 2.x): confira se está marcado como antigo")
        if re.search(r"sk-ant-[A-Za-z0-9_-]{20,}", codigo):
            erros.append(f"bloco #{i}: parece uma chave de API real")
        for mod in set(re.findall(r"claude-[a-z0-9]+(?:-[a-z0-9.]+)*", codigo)):
            if re.search(r"-20\d{6}$", mod):
                erros.append(f"bloco #{i}: ID de modelo com sufixo de data: {mod}")
            elif mod not in MODELOS_OK and not mod.startswith("claude-code"):
                avisos.append(f"bloco #{i}: ID de modelo fora da lista: {mod}")
    metricas["py"] = f"{py_ok}/{py_total}"
    metricas["codigos"] = len(p.codigos)

    if eh_dia(nome):
        n = int(nome.split("-")[1])
        # atributos do body
        for attr in ("data-pagina", "data-dia", "data-titulo", "data-tema", "data-data", "data-horas"):
            if not p.body.get(attr):
                erros.append(f"<body> sem {attr}")
        if p.body.get("data-pagina") != nome:
            erros.append(f"data-pagina deveria ser {nome}")
        if p.body.get("data-dia") and int(p.body["data-dia"]) != n:
            erros.append(f"data-dia deveria ser {n}")
        # seções
        for s in SECOES_DIA:
            if s not in p.secoes:
                erros.append(f"seção ausente: #{s}")
        ordem = [s for s in p.secoes if s in SECOES_DIA]
        if ordem != [s for s in SECOES_DIA if s in ordem]:
            avisos.append(f"seções fora da ordem esperada: {ordem}")
        if "nav-dia" not in p.ids:
            erros.append('falta <nav class="navegacao-dia" id="nav-dia">')
        # prefixo dos ids
        pref = f"d{n:02d}-"
        for i in p.check_ids:
            if not i.startswith(pref):
                erros.append(f"id de checkbox fora do padrão {pref}*: {i}")
        # mínimos
        pal_teoria = p.palavras_por_secao["teoria"] + p.palavras_por_secao["exemplos"] * 0
        if pal_teoria < 1800:
            erros.append(f"teoria curta: {pal_teoria} palavras (mínimo 1800; alvo 2000)")
        if p.h3_por_secao["teoria"] < 6:
            erros.append(f"teoria com {p.h3_por_secao['teoria']} subseções <h3> (mínimo 6)")
        if len(p.codigos) < 4:
            erros.append(f"só {len(p.codigos)} blocos de código (mínimo 4)")
        if p.checks_por_secao["pratica"] < 8:
            erros.append(f"prática com {p.checks_por_secao['pratica']} passos marcáveis (mínimo 8)")
        if p.checks_por_secao["entrega"] < 4:
            erros.append(f"entrega com {p.checks_por_secao['entrega']} itens (mínimo 4)")
        if p.armadilhas_por_secao["armadilhas"] < 4:
            erros.append(f"armadilhas: {p.armadilhas_por_secao['armadilhas']} (mínimo 4)")
        if p.armadilhas_por_secao["entrevista"] < 3:
            erros.append(f"perguntas de entrevista: {p.armadilhas_por_secao['entrevista']} (mínimo 3)")
        if "textarea" not in texto or 'class="diario"' not in texto:
            erros.append("falta o campo de diário (textarea.diario)")
        # quizzes
        quizzes = coletar_quizzes(texto)
        if len(quizzes) < 6:
            erros.append(f"quiz com {len(quizzes)} perguntas (mínimo 6)")
        pos = []
        for q in quizzes:
            if q["opcoes"] < 3:
                erros.append(f"quiz {q['id']}: {q['opcoes']} alternativas (mínimo 3)")
            if q["corretas"] != 1:
                erros.append(f"quiz {q['id']}: {q['corretas']} alternativas corretas (deve ser 1)")
            if not q["explicacao"]:
                erros.append(f"quiz {q['id']}: sem explicação")
            pos.append(q["idx"])
        if pos and Counter(pos).most_common(1)[0][1] / len(pos) > 0.6 and len(pos) >= 6:
            avisos.append(f"posição da alternativa correta pouco variada: {Counter(pos)}")
        # exercícios
        niveis = Counter(e["nivel"] for e in p.exercicios)
        if len(p.exercicios) < 4:
            erros.append(f"{len(p.exercicios)} exercícios (mínimo 4 + 1 de arquiteto)")
        if niveis["arquiteto"] < 1:
            erros.append("falta o exercício 'arquiteto'")
        if niveis["basico"] < 1 or niveis["intermediario"] < 1 or niveis["desafio"] < 1:
            erros.append(f"faltam níveis nos exercícios: {dict(niveis)}")
        for e in p.exercicios:
            if not e["solucao"]:
                erros.append(f"exercício {e['id']}: sem solução")
            if not any(c.endswith("-ok") for c in e["checks"]):
                erros.append(f"exercício {e['id']}: sem checkbox '-ok'")
        metricas.update(quiz=len(quizzes), ex=len(p.exercicios), tarefas=len(p.check_ids),
                        palavras=pal_teoria, h3=p.h3_por_secao["teoria"], arm=p.armadilhas_por_secao["armadilhas"])
    return erros, avisos, metricas


def main() -> int:
    alvo = sys.argv[1] if len(sys.argv) > 1 else None
    arquivos = sorted(p for p in RAIZ.glob("*.html") if not p.name.startswith("_"))
    if alvo:
        arquivos = [a for a in arquivos if a.stem == alvo]
        if not arquivos:
            print(f"página não encontrada: {alvo}")
            return 2
    todos = {a.stem for a in arquivos}
    total_erros = total_avisos = 0
    linhas = []
    for arq in arquivos:
        erros, avisos, m = validar(arq, todos)
        total_erros += len(erros)
        total_avisos += len(avisos)
        kb = arq.stat().st_size / 1024
        resumo = ""
        if "quiz" in m:
            resumo = (f"quiz {m['quiz']} · ex {m['ex']} · tarefas {m['tarefas']} · teoria {m['palavras']}p/{m['h3']}h3 · "
                      f"arm {m['arm']} · py {m['py']}")
        linhas.append(f"{arq.name:<16}{kb:7.1f} KB  {'OK  ' if not erros else 'ERRO'}  {resumo}")
        for e in erros:
            print(f"  ERRO  {arq.name}: {e}")
        for a in avisos:
            print(f"  AVISO {arq.name}: {a}")
    print()
    print("\n".join(linhas))
    print(f"\n{len(arquivos)} páginas · {total_erros} erros · {total_avisos} avisos")
    return 1 if total_erros else 0


if __name__ == "__main__":
    sys.exit(main())
