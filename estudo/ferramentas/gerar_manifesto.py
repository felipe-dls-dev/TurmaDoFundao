#!/usr/bin/env python3
"""Gera js/manifesto.js a partir das páginas do site.

O manifesto diz ao menu e à página inicial quais dias existem, seus títulos e
quais checkboxes/quizzes cada dia tem (para calcular o progresso sem abrir a página).

Rode sempre que editar uma página (adicionar/remover tarefas ou quizzes):

    python ferramentas/gerar_manifesto.py
"""
from __future__ import annotations

import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PADRAO_DIA = re.compile(r"^dia-(\d{2})\.html$")


class Leitor(HTMLParser):
    """Extrai atributos do <body>, ids de checkboxes/quizzes/exercícios e a contagem de palavras."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.body: dict[str, str] = {}
        self.checks: list[str] = []
        self.quizzes: list[str] = []
        self.exercicios: list[str] = []
        self.palavras = 0
        self._ignorar = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        a = {k: (v or "") for k, v in attrs}
        classes = a.get("class", "").split()
        if tag == "body":
            self.body = {k: v for k, v in a.items() if k.startswith("data-")}
        elif tag == "input" and a.get("type") == "checkbox" and "data-progress" in a and a.get("id"):
            self.checks.append(a["id"])
        elif tag == "div" and "quiz" in classes and a.get("id"):
            self.quizzes.append(a["id"])
        elif tag == "article" and "exercicio" in classes and a.get("id"):
            self.exercicios.append(a["id"])
        elif tag in ("script", "style"):
            self._ignorar += 1

    def handle_endtag(self, tag: str) -> None:
        if tag in ("script", "style") and self._ignorar:
            self._ignorar -= 1

    def handle_data(self, data: str) -> None:
        if not self._ignorar:
            self.palavras += len(data.split())


def ler_pagina(caminho: Path) -> Leitor:
    leitor = Leitor()
    leitor.feed(caminho.read_text(encoding="utf-8"))
    return leitor


def main() -> int:
    dias = []
    for arq in sorted(RAIZ.glob("dia-*.html")):
        m = PADRAO_DIA.match(arq.name)
        if not m:
            continue
        leitor = ler_pagina(arq)
        b = leitor.body
        dias.append({
            "id": arq.stem,
            "n": int(m.group(1)),
            "titulo": b.get("data-titulo", arq.stem),
            "tema": b.get("data-tema", ""),
            "data": b.get("data-data", ""),
            "horas": b.get("data-horas", ""),
            "checks": leitor.checks,
            "quizzes": leitor.quizzes,
            "exercicios": leitor.exercicios,
            "palavras": leitor.palavras,
        })

    paginas = {}
    for nome in ("setup", "projeto", "glossario", "recursos"):
        arq = RAIZ / f"{nome}.html"
        if arq.exists():
            leitor = ler_pagina(arq)
            paginas[nome] = {
                "titulo": leitor.body.get("data-titulo", nome),
                "checks": leitor.checks,
                "palavras": leitor.palavras,
            }

    saida = RAIZ / "js" / "manifesto.js"
    saida.parent.mkdir(exist_ok=True)
    corpo = {"dias": dias, "paginas": paginas}
    saida.write_text(
        "/* Gerado por ferramentas/gerar_manifesto.py. Não edite à mão. */\n"
        "window.MANIFESTO = " + json.dumps(corpo, ensure_ascii=False, indent=1) + ";\n",
        encoding="utf-8",
    )
    total_checks = sum(len(d["checks"]) for d in dias)
    total_quiz = sum(len(d["quizzes"]) for d in dias)
    total_ex = sum(len(d["exercicios"]) for d in dias)
    palavras = sum(d["palavras"] for d in dias)
    print(f"{len(dias)} dias · {total_checks} tarefas · {total_quiz} quizzes · {total_ex} exercícios · ~{palavras:,} palavras")
    print(f"escrito: {saida.relative_to(RAIZ.parent)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
