<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Night Parade

Bullet hell no estilo Touhou, em WebGL2 e JavaScript puros. Sem engine, sem biblioteca, sem arquivo de imagem ou som. Abre com dois cliques em `index.html`.

## Pedido (2026-12-22)
"make a bullet hell game [...] identify Touhou's mechanics, but with current and very realistic graphics, [...] 5 phases at the beginning, each one more difficult than the other [...] no game engine just raw code and math runs fully in the browser"

## Decidido por mim, ainda não confirmado
Nome, história (o cortejo da noite que não acaba), a andarilha Suzu, os cinco chefes-máscara, textos em inglês, música original calculada, quatro dificuldades.

## Mecânicas de Touhou que estão aqui
Coração de 1,9 unidade, foco, raspão que valoriza moedas, cartões com nome, tempo e captura, bomba com janela salvadora de 9 quadros, força de 1 a 4 com companheiros, linha de coleta no alto, vida extra por pontos, tiro que vira estrela no fim do cartão, conversa antes do chefe, treino por fase.

## Fases
| # | Lugar | Chefe | Cartões | Ideia nova |
|---|---|---|---|---|
| 1 | Portais afogados, pôr do sol | Akane, raposa | 2 | anéis e mira |
| 2 | Pinheiros sob a lua | Fubuki, viúva da neve | 3 | projéteis que param e mudam |
| 3 | Mar de tempestade | Isana, dragão | 3 | feixes retos, raios e serpentes |
| 4 | Garganta de lava | Enra, oni | 4 | gravidade e roda de feixes |
| 5 | Mar de nuvens até o amanhecer | Tokoyo, quem guarda a noite | 5 | tudo junto |

Dificuldade medida com o piloto (`js/sim/pilot.js`), toques somados nos 4 níveis e 4 sementes: 9, 52, 87, 167, 259.

## Mapa
- `config.js`: todos os números. `js/manifest.js`: ordem de carga.
- `js/sim/`: regras, passo fixo de 60 Hz, com semente; não conhece tela nem som, só emite acontecimentos.
- `js/stages/`: um arquivo por fase. Padrões são geradores: `yield n` espera n quadros. `stagehand.js` é o vocabulário.
- `js/gfx/`: `scenes` (paisagens por raio), `masks` e `figures` (corpos por distância), `sprites` (relevo e vidro dos projéteis), `ribbons` (seda e feixes), `post`, `renderer`.
- `js/audio/`: `dsp` (sons), `themes` (partituras em graus), `audio` (mesa e sequenciador).

## Conferir
- `node --test "tests/*.test.mjs"`
- `node tools/rank.mjs 0.5 [nível]`: dificuldade por fase e por cartão.
- `node tools/real.mjs pasta`: laço real com teclas, num navegador escondido. `node tools/play.mjs`: fotos com o piloto.
- Atalho: `index.html?stage=3&level=2` abre direto na fase; `&pilot` joga sozinho.
