## Setup

1. Link hospedado pelo render: https://projeto-programacao-internet.onrender.com/inicio.html

## O que NÃO foi feito

- **RNF01** - Compatibilidade e Suporte Mobile: O sistema deve ser compatível e otimizado para execução em dispositivos móveis (smartphones), garantindo interface responsiva e bom desempenho
- **RF01** - Alerta Personalizado: Implementar o componente de alerta customizado com as opções de OK / Cancelar.
- **RF02** - Correções estéticas: Remover emojis e icons desarmônicos e melhor escrever alguns nomes
- **RF03** - Ampliação da exibição no calendário: Possibilitar a exibição simples do treino completo, não apenas nome do treino e volume load.
- **RF04** - Rotina em Segundo Plano: O sistema deve manter a rotina de treino e os temporizadores ativos e com o estado preservado quando o usuário sair da tela, mas não abandonar a execução.



## Segurança — pontos que valem atenção antes de considerar isso pronto

- `express-session` está usando o `MemoryStore` padrão. Funciona para desenvolvimento, mas todo mundo é
  deslogado se o processo reiniciar, e não escala pra mais de um processo
  Node. Para produção, trocar por `connect-mysql2` ou similar.