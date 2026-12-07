# Arquiteto de IA em 14 dias

Material de estudo para quem trabalha com dados e quer migrar para arquitetura de IA: um plano
intensivo de duas semanas, com um site de estudo local (teoria, exemplos de código, prática guiada,
quiz e exercícios com gabarito) e um projeto único que cresce a cada dia.

## O que há aqui

| Caminho | O que é |
|---|---|
| [`estudo/`](estudo/) | O site de estudo (HTML, CSS e JavaScript puros, sem build e sem internet para funcionar) |
| [`PLANO_INTENSIVO_2_SEMANAS.md`](PLANO_INTENSIVO_2_SEMANAS.md) | O plano dia a dia, com horas, entregáveis e regras |
| [`PLANO_DE_ESTUDOS.md`](PLANO_DE_ESTUDOS.md) | O plano de 12 meses, para aprofundar depois do intensivo |

## Como abrir o site

No Windows, dê dois cliques em `estudo/iniciar.bat`: ele sobe um servidor local em
`http://localhost:8765` e abre o navegador. Em qualquer sistema, dentro da pasta `estudo/`:

```
python -m http.server 8765
```

e acesse `http://localhost:8765`. Abrir `estudo/index.html` direto também funciona, mas o progresso
salvo no navegador é mais confiável com o servidor local. Veja [`estudo/LEIA-ME.md`](estudo/LEIA-ME.md).

## O projeto de estudo

Um assistente analítico que responde perguntas de negócio em linguagem natural sobre o dataset público
`bigquery-public-data.thelook_ecommerce`. Ao longo dos 14 dias ele ganha, camada por camada:
chamada de LLM com custo medido, API, text-to-SQL com segurança, avaliação, RAG, detecção de anomalias,
agente investigador, servidor MCP, guardrails, observabilidade, deploy e documentação de arquitetura.
O código de cada passo está nas páginas do site; este repositório guarda o material, não o projeto pronto.

## Conferindo o material

Depois de editar uma página, dentro de `estudo/`:

```
python ferramentas/gerar_manifesto.py
python ferramentas/validar_site.py
```

O validador confere estrutura, conteúdo mínimo, sintaxe dos blocos Python, links e o uso de APIs que os
modelos atuais rejeitam.

## Aviso

Preços, nomes de modelos, versões de bibliotecas e datas regulatórias mudam. O material marca onde
conferir e aponta a fonte oficial; em caso de dúvida, a documentação oficial vence.
