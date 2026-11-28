# Ficha Fácil — Painel do cliente

Painel web da organização dona do evento (paróquia, comissão, associação, produtora): cadastro, acesso,
usuários e convites. Depois: cardápio, eventos, funcionários, aparelhos e relatórios.
React 19 + Vite + Tailwind 4, sem biblioteca de componentes (peças em `src/components/ui.jsx`).

## Começando

```bash
npm install
npm run dev        # http://localhost:5173 (a API precisa estar em http://localhost:3000)
```

Em desenvolvimento o Vite encaminha `/api/*` para a API (sem CORS). Em produção, defina `VITE_API_URL`
com o endereço público da API. Sem SMTP configurado na API, os códigos e links dos e-mails aparecem no console dela.

| Comando | O que faz |
|---|---|
| `npm run dev` | Painel com recarga automática |
| `npm run build` | Gera `dist/` |
| `npm test` | Testes (vitest + Testing Library) |
| `npm run coverage` | Testes com cobertura: 100% em `src/lib`, cliente da API, campo do código e tema |

## Telas

| Rota | |
|---|---|
| `/login` | Entrar. Conta não confirmada leva para a confirmação com um código novo |
| `/cadastro` | Cria a organização e o administrador |
| `/verificar-conta?email=` | Código de 6 dígitos (cola o código inteiro, reenvio a cada 60 s) |
| `/esqueci-senha` | Pede o código e troca a senha na mesma tela |
| `/convite/:token` | Link do e-mail de convite: cria a senha e entra |
| `/` | Início: o caminho até o primeiro evento |
| `/usuarios` | Só administrador: perfis, desativar, convites pendentes (reenviar, cancelar) |
| `/cardapio` | Só administrador: setores e itens da organização |
| `/eventos`, `/eventos/novo`, `/eventos/:id` | Eventos, criação a partir do cardápio, compra de caixas-dia por Pix e aparelhos |
| `/funcionarios` | Só administrador: operadores e supervisores (PIN) |
| `/relatorios`, `/eventos/:id/relatorios?aba=` | Ao vivo, vendas, fichas, fechamento dos caixas, Pix e cartão, alertas, auditoria |

## Visual

- Cores do ícone do app: laranja `#D9480F` e a tinta `#1F1B16`. No modo claro o contraste é alto: texto em tinta,
  campos com borda de 2 px em tinta e laranja escurecido (`--laranja-texto`) para textos pequenos.
- Tema claro, escuro ou do sistema (`ff:tema` no localStorage; aplicado no `index.html` antes de desenhar).
- Títulos em Archivo estreita; a ficha das telas de acesso usa IBM Plex Mono, imitando a impressão térmica de 58 mm.
  Ela "sai da impressora" ao abrir a tela e mostra o que a pessoa digita (respeita "reduzir movimento").
- Tokens em `src/index.css` (`--bancada`, `--papel`, `--tinta`, `--laranja`…), usados como classes do Tailwind
  (`bg-papel`, `text-tinta`, `border-laranja`…).
