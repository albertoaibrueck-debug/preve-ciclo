# Mon Quotidien

PWA do casal: ciclo, planos a dois e planner individual. Site estático (GitHub Pages) + Planilha Google via Apps Script.

- `core.js`: cálculo do ciclo · `app.js`: aba do casal, água, lembretes, notificações
- `planner.js` / `planner.css`: abas, planos do casal e área individual (dias, ano, metas, pastas)
- `apps-script/Planner.gs`: servidor do planner; as instruções de instalação estão no topo do arquivo

Ao mudar qualquer arquivo, aumente o número de `SHELL` em `sw.js`. Sem isso os celulares continuam na versão antiga.
