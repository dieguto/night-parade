<!-- PROTOTYPE - NOT FOR PRODUCTION -->
# Night Parade

Bullet hell vertical com cinco fases e chefes-máscara. WebGL 2 e JavaScript puros: sem engine, sem biblioteca e sem arquivo de imagem ou som. Até a música é calculada.

*A five-stage bullet hell with mask bosses, in raw WebGL 2 and JavaScript: no engine, no library, no image or sound file.*

![Fase 1: Akane, a raposa, nos portais afogados](evidence/02-gates.jpg)

<sub>Fase 1: Akane, a raposa, nos portais afogados</sub>

<table>
<tr><td width="50%"><img src="evidence/03-pines.jpg" alt="Fase 2: pinheiros sob a lua"><br><sub>Fase 2: pinheiros sob a lua</sub></td><td width="50%"><img src="evidence/04-storm.jpg" alt="Fase 3: mar de tempestade"><br><sub>Fase 3: mar de tempestade</sub></td></tr>
<tr><td width="50%"><img src="evidence/05-forge.jpg" alt="Fase 4: garganta de lava"><br><sub>Fase 4: garganta de lava</sub></td></tr>
</table>

## A ideia

Um cortejo da noite que não acaba. A andarilha Suzu atravessa cinco lugares, do pôr do sol ao amanhecer, e enfrenta em cada um o dono de uma máscara. O jogo estuda as mecânicas clássicas do gênero popularizado por Touhou, com cenários realistas e arte, personagens e música próprios.

## O que eu estava testando

Se as mecânicas do bullet hell clássico funcionam com gráficos modernos e realistas sem perder a leitura dos projéteis. E se cinco fases conseguem ficar cada vez mais difíceis: a dificuldade é medida por um piloto automático que joga todas elas.

## Como rodar

Abra `index.html` com dois cliques, num Chrome, Edge ou Firefox atual com aceleração de hardware. Não precisa instalar nada, nem de servidor ou internet. Precisa de WebGL 2. Atalhos no endereço: `?stage=3&level=2` abre direto numa fase, e `?pilot` joga sozinho.

## Como jogar

| Tecla | Ação |
|---|---|
| Setas ou `WASD` | mover |
| `Z`, `J` ou `Espaço` (segurar) | atirar |
| `Shift` | foco: anda devagar e mostra o ponto que pode ser atingido |
| `X` ou `K` | bomba, que também salva logo depois de um golpe |
| `Esc` ou `P` | pausa |

Passar raspando nos projéteis aumenta o valor das moedas. São quatro dificuldades e um treino por fase.

| Fase | Lugar | Chefe |
|---|---|---|
| 1 | Portais afogados, pôr do sol | Akane, a raposa |
| 2 | Pinheiros sob a lua | Fubuki, a viúva da neve |
| 3 | Mar de tempestade | Isana, o dragão |
| 4 | Garganta de lava | Enra, o oni |
| 5 | Mar de nuvens até o amanhecer | Tokoyo, quem guarda a noite |

## Como funciona

- **Simulação separada da tela:** passo fixo de 60 Hz, com semente, sem conhecer imagem nem som.
- **Padrões são geradores:** cada fase é um roteiro em que `yield n` espera n quadros.
- **Cenários e máscaras** desenhados por raios e campos de distância, direto no shader.

Mapa dos arquivos e medições: [brief.md](brief.md).

## Testes

```powershell
node --test "tests/*.test.mjs"
node tools/rank.mjs 0.5
```

O segundo comando mede a dificuldade de cada fase com o piloto automático.

## Estado

Protótipo com as cinco fases. A dificuldade foi medida por simulação; falta o teste de gente.

---

Desenvolvido com [Claude Code](https://claude.com/claude-code).
