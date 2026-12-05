/**
 * Conteúdo central dos guias da Central de Ajuda.
 *
 * Os dados ficam independentes da interface para permitir
 * reutilização na navegação interativa e na impressão do manual.
 */

export interface HelpGuideSection {
  title: string;
  paragraphs?: string[];
  steps?: string[];
  example?: string;
  result?: string;
  attention?: string;
}

export interface HelpGuideImage {
  id: string;
  src: string;
  alt: string;
  caption: string;
}

export interface HelpGuide {

  id: string;
  title: string;
  description: string;
  topics: string[];
  sections: HelpGuideSection[];
  images?: HelpGuideImage[];
}

export const helpGuides: HelpGuide[] = [
  {
    id: "primeiros-passos",
    title: "Primeiros passos e acesso",
    description: "Conheça o CCPF, acesse sua conta e entenda a organização inicial do ambiente.",
    topics: [
      "Acesso e navegação pelo sistema",
      "Conhecendo o ambiente financeiro",
      "Seleção do contexto familiar",
      "Cuidados iniciais com os dados",
    ],
    sections: [
      {
        title: "Conhecendo o CCPF",
        paragraphs: [
          "O CCPF é uma ferramenta para organizar informações financeiras, acompanhar movimentações e visualizar compromissos de um ambiente familiar ou pessoal.",
          "Os recursos disponíveis podem variar conforme as permissões do usuário, o ambiente selecionado e as funcionalidades liberadas para a conta.",
        ],
      },
      {
        title: "Acesso e navegação",
        steps: [
          "Acesse o CCPF pelo endereço disponibilizado para sua organização.",
          "Entre com as credenciais da sua conta.",
          "Após a autenticação, utilize o menu lateral para navegar pelos módulos disponíveis.",
          "Abra a opção Ajuda sempre que precisar consultar este manual.",
        ],
        result: "Você estará no ambiente autenticado e poderá acessar os módulos liberados para seu usuário.",
        attention: "Se não conseguir entrar, confira os dados informados e utilize o fluxo de recuperação de acesso disponibilizado na tela de autenticação.",
      },
      {
        title: "Ambiente familiar e contexto ativo",
        paragraphs: [
          "Quando sua conta participa de um ambiente familiar, confira qual ambiente está selecionado antes de consultar ou registrar informações.",
          "As contas, movimentações e demais informações financeiras pertencem ao contexto correspondente. Uma operação feita no ambiente errado pode comprometer a organização dos dados.",
        ],
        steps: [
          "Confira o ambiente familiar indicado no cabeçalho do sistema.",
          "Se houver mais de um ambiente disponível, selecione aquele em que deseja trabalhar.",
          "Antes de salvar um lançamento, confira novamente o contexto ativo.",
        ],
        attention: "Não compartilhe sua senha. Cada pessoa deve utilizar sua própria conta, respeitando as permissões concedidas.",
      },
      {
        title: "Cuidados iniciais",
        steps: [
          "Cadastre as contas financeiras que serão utilizadas no controle.",
          "Confira os saldos iniciais antes de começar a registrar movimentações.",
          "Organize as categorias que representam sua realidade financeira.",
          "Registre receitas, despesas e transferências com datas e valores corretos.",
        ],
        result: "Uma configuração inicial consistente facilita a leitura dos saldos e do histórico.",
      },
    ],
  },
  {
    id: "dashboard",
    title: "Dashboard e visão financeira",
    description: "Entenda os indicadores e acompanhe a situação financeira em um só lugar.",
    images: [
      {
        id: "dashboard-visao-geral",
        src: "/images/help/dashboard-visao-geral.webp",
        alt: "Visão geral do Dashboard financeiro do CCPF, com indicadores, gráficos, metas, movimentações recentes e próximas contas.",
        caption: "Dashboard financeiro: acompanhe saldos, receitas, despesas, cartões, metas e movimentações em um único lugar.",
      },
    ],
    topics: [
      "Visão geral das finanças",
      "Receitas, despesas e saldo",
      "Indicadores e períodos",
      "Interpretação dos valores apresentados",
    ],
    sections: [
      {
        title: "Para que serve o Dashboard",
        paragraphs: [
          "O Dashboard reúne informações resumidas para facilitar o acompanhamento da situação financeira do ambiente ativo.",
          "Ele funciona como um ponto de consulta. Para conferir detalhes ou corrigir um lançamento, acesse o módulo responsável pelo registro.",
        ],
      },
      {
        title: "Como interpretar os valores",
        steps: [
          "Confira o período ou referência selecionada, quando houver filtro disponível.",
          "Observe os valores de receitas e despesas apresentados.",
          "Compare os indicadores com os saldos das contas.",
          "Quando encontrar uma diferença, consulte as movimentações e o histórico para identificar os lançamentos envolvidos.",
        ],
        example: "Se uma despesa foi registrada em uma conta, confira a movimentação dessa conta e o período utilizado no Dashboard. A data do lançamento influencia a consulta.",
        result: "Você terá uma visão resumida e poderá acessar os módulos de origem para investigar os valores.",
        attention: "Indicadores resumidos não substituem a conferência dos lançamentos individuais. Considere sempre o período e o contexto selecionados.",
      },
      {
        title: "Conferência financeira",
        paragraphs: [
          "Para uma conferência mais precisa, compare os valores do Dashboard com as contas, transações, faturas e compromissos registrados.",
          "Transferências entre contas representam deslocamento de dinheiro e não devem ser interpretadas como receita ou despesa de consumo.",
        ],
      },
    ],
  },
  {
    id: "contas",
    title: "Contas, saldos e movimentações",
    description: "Cadastre contas financeiras e acompanhe entradas, saídas e saldos.",
    topics: [
      "Cadastro e organização de contas",
      "Tipos de conta e saldo inicial",
      "Consulta de saldos",
      "Movimentações de cada conta",
      "Transferências entre contas",
    ],
    sections: [
      {
        title: "Cadastrar uma conta",
        paragraphs: [
          "O módulo Contas permite organizar os locais em que o dinheiro está guardado ou circula, como dinheiro em espécie, contas bancárias e contas digitais.",
        ],
        steps: [
          "Acesse Contas pelo menu do sistema.",
          "Selecione a opção para criar uma nova conta.",
          "Informe um nome que facilite a identificação.",
          "Escolha o tipo de conta adequado.",
          "Informe a moeda e o saldo inicial correspondente à data de início do controle.",
          "Revise os dados e salve o cadastro.",
        ],
        example: "Você pode cadastrar uma conta chamada Banco Principal, selecionar o tipo Conta corrente e informar o saldo existente no início do controle.",
        result: "A conta ficará disponível para consulta e, conforme as permissões, para utilização nos lançamentos.",
        attention: "O saldo inicial deve representar o valor real na data de referência. Não cadastre novamente como receita um valor que já foi incluído no saldo inicial.",
      },
      {
        title: "Tipos de conta",
        paragraphs: [
          "O cadastro oferece tipos como dinheiro, conta corrente, poupança, conta digital, investimento e outros. Escolha a classificação que melhor representa a finalidade da conta.",
        ],
      },
      {
        title: "Consultar movimentações",
        steps: [
          "Abra a conta desejada na listagem.",
          "Confira os dados e o saldo apresentados.",
          "Consulte as movimentações associadas à conta.",
          "Compare datas, descrições e valores para localizar uma entrada ou saída.",
        ],
        result: "Você poderá acompanhar como o saldo da conta foi formado pelas movimentações registradas.",
      },
      {
        title: "Transferir entre contas",
        steps: [
          "Acesse Transações e escolha a opção de transferência.",
          "Selecione a conta de origem.",
          "Selecione uma conta de destino diferente da origem.",
          "Informe o valor e, se desejar, uma descrição.",
          "Confira os dados e confirme a transferência.",
        ],
        example: "Ao transferir R$ 300,00 da conta corrente para uma conta digital, o valor sai da primeira e entra na segunda.",
        result: "As duas contas refletem a transferência: uma saída na origem e uma entrada no destino.",
        attention: "Transferência não é receita nem despesa de consumo. Não registre a mesma operação também como uma receita ou despesa comum.",
      },
    ],
  },
  {
    id: "receitas-despesas",
    title: "Receitas, despesas e transferências",
    description: "Registre movimentações corretamente e mantenha o histórico financeiro organizado.",
    topics: [
      "Cadastro de receitas",
      "Cadastro de despesas",
      "Categorias e datas",
      "Despesas recorrentes",
      "Compras parceladas",
      "Transferências financeiras",
      "Edição e consulta de lançamentos",
    ],
    sections: [
      {
        title: "Registrar uma receita",
        steps: [
          "Acesse Transações.",
          "Escolha a opção Nova receita.",
          "Informe a conta em que o dinheiro será recebido.",
          "Preencha o valor, a data e a categoria correspondente.",
          "Selecione a forma de recebimento disponível.",
          "Revise e salve o lançamento.",
        ],
        example: "Ao receber R$ 2.500,00 de salário, registre uma receita na conta em que o pagamento foi depositado, com a data efetiva do recebimento.",
        result: "A receita será registrada e refletirá na movimentação da conta conforme as regras do lançamento.",
      },
      {
        title: "Registrar uma despesa",
        steps: [
          "Acesse Transações e escolha Nova despesa.",
          "Informe a conta utilizada no pagamento.",
          "Preencha o valor, a data e a categoria.",
          "Selecione a forma de pagamento disponível.",
          "Confira a descrição e salve.",
        ],
        example: "Ao pagar R$ 150,00 de supermercado com dinheiro da conta corrente, registre uma despesa nessa conta e utilize a categoria adequada.",
        result: "A despesa ficará disponível na consulta de transações e no histórico financeiro.",
        attention: "Confira a conta e a data. Um lançamento associado à conta errada prejudica a conferência do saldo.",
      },
      {
        title: "Despesas recorrentes",
        paragraphs: [
          "Uma despesa recorrente representa um compromisso que se repete, como aluguel, mensalidade ou serviço contratado.",
          "Cadastrar o compromisso recorrente não significa que o dinheiro já saiu da conta. O pagamento deve ser registrado posteriormente no fluxo de contas recorrentes.",
        ],
        steps: [
          "Na criação da despesa, escolha a modalidade de conta recorrente, quando aplicável.",
          "Preencha os dados solicitados e salve o compromisso.",
          "Acompanhe a ocorrência na área de contas recorrentes.",
          "Quando pagar, utilize a ação de pagamento correspondente.",
          "Confira a conta, a data e os dados do pagamento antes de confirmar.",
        ],
        example: "Cadastrar o aluguel de R$ 1.200,00 cria o compromisso. Quando o aluguel for efetivamente pago, registre o pagamento para refletir a saída financeira.",
        attention: "Não considere o simples cadastro da recorrência como pagamento realizado.",
      },
      {
        title: "Compras parceladas",
        paragraphs: [
          "O CCPF permite organizar despesas parceladas por meio da modalidade de compra parcelada. O cadastro apresenta as informações do parcelamento e suas parcelas.",
        ],
        steps: [
          "Na criação de uma despesa, selecione a modalidade Compra parcelada.",
          "Informe os dados solicitados, incluindo valor, data e quantidade de parcelas.",
          "Confira as condições e salve.",
          "Acompanhe o plano e as parcelas nas áreas correspondentes.",
          "Registre os pagamentos conforme forem realizados.",
        ],
        attention: "Confira a modalidade escolhida. Um parcelamento comum e uma compra feita no cartão de crédito seguem fluxos diferentes no sistema.",
      },
      {
        title: "Consultar e corrigir lançamentos",
        steps: [
          "Acesse a listagem de transações.",
          "Utilize os filtros e a pesquisa disponíveis para localizar o lançamento.",
          "Confira os dados antes de editar.",
          "Salve a correção e verifique o resultado na listagem e na conta relacionada.",
        ],
        result: "O histórico ficará mais consistente quando os registros refletirem os valores, datas e categorias reais.",
      },
    ],
  },
  {
    id: "cartoes",
    title: "Cartões de crédito e faturas",
    description: "Acompanhe compras, parcelas, ciclos de fatura e pagamentos de cartões.",
    topics: [
      "Cadastro de cartões",
      "Compras à vista e parceladas",
      "Faturas e períodos",
      "Fechamento e vencimento",
      "Pagamento de fatura",
      "Principal, juros, taxas e desconto",
      "Diferença entre compra e pagamento da fatura",
    ],
    sections: [
      {
        title: "Organização dos cartões",
        paragraphs: [
          "O módulo de cartões permite acompanhar compras realizadas no crédito, parcelas e faturas associadas ao cartão.",
          "Mantenha os dados do cartão organizados para identificar corretamente as compras e acompanhar os compromissos futuros.",
        ],
        steps: [
          "Acesse Cartões de crédito.",
          "Confira os cartões cadastrados e suas informações.",
          "Utilize as opções disponíveis na tela para cadastrar ou consultar um cartão.",
          "Confira os dados do cartão antes de registrar compras.",
        ],
      },
      {
        title: "Registrar uma compra",
        steps: [
          "Abra o cartão correspondente.",
          "Escolha a opção para registrar uma compra.",
          "Informe o valor total e a data da compra.",
          "Informe a quantidade de parcelas, de uma compra à vista até o parcelamento permitido.",
          "Selecione a categoria da despesa.",
          "Se necessário, informe subcategoria e observações.",
          "Revise os dados e confirme.",
        ],
        example: "Uma compra de R$ 600,00 em 3 parcelas gera o parcelamento correspondente, com parcelas distribuídas nas faturas conforme o ciclo do cartão.",
        result: "A compra e suas parcelas poderão ser consultadas nos detalhes do cartão e nas faturas.",
        attention: "A data da compra não pode ser posterior à data atual. Confira também o cartão e a categoria antes de confirmar.",
      },
      {
        title: "Entender as faturas",
        paragraphs: [
          "As faturas agrupam as parcelas e compras atribuídas a cada período do cartão. Na consulta, confira o mês de referência, vencimento, quantidade de compras e parcelas, total, valor pago, saldo restante e situação.",
        ],
        steps: [
          "Acesse a área de Cartões de crédito.",
          "Localize a fatura desejada.",
          "Confira o mês de referência e a data de vencimento.",
          "Abra os detalhes para consultar compras, parcelas e pagamentos.",
        ],
        result: "Você poderá identificar o que compõe o valor da fatura e quanto ainda falta pagar.",
      },
      {
        title: "Registrar o pagamento da fatura",
        paragraphs: [
          "O pagamento da fatura é uma liquidação do compromisso do cartão. Ele utiliza uma conta de saída e registra a movimentação financeira correspondente.",
          "O formulário separa o principal amortizado, os juros, as taxas e multas e o desconto. Essa separação permite representar corretamente a composição da liquidação.",
        ],
        steps: [
          "Abra os detalhes da fatura que deseja pagar.",
          "Na área Registrar pagamento, selecione a conta de saída.",
          "Escolha a forma de pagamento disponível: dinheiro, Pix, boleto ou cartão de débito.",
          "Informe a data do pagamento.",
          "Informe o principal amortizado, respeitando o saldo máximo indicado.",
          "Preencha juros e taxas/multas, se existirem.",
          "Informe desconto somente quando houver uma redução efetiva do saldo da fatura.",
          "Confira o valor movimentado na conta e, se desejar, adicione observações.",
          "Revise tudo e selecione Registrar pagamento.",
        ],
        example: "Se uma liquidação tiver principal de R$ 500,00, juros de R$ 10,00 e taxas de R$ 5,00, sem desconto, o valor movimentado será R$ 515,00. Um desconto reduz o saldo da fatura sem representar saída de dinheiro.",
        result: "O pagamento será registrado no histórico da fatura e a conta selecionada refletirá a movimentação calculada pelo sistema.",
        attention: "O desconto reduz o saldo da fatura sem movimentar dinheiro. Confira o campo Valor movimentado na conta antes de confirmar.",
      },
      {
        title: "A regra mais importante: compra não é pagamento da fatura",
        paragraphs: [
          "A compra no cartão é registrada como despesa no momento do lançamento da compra. O pagamento posterior da fatura representa a saída de dinheiro da conta utilizada para liquidar o compromisso.",
          "Não registre o pagamento da fatura como uma segunda despesa comum. Isso duplicaria a despesa no controle financeiro.",
        ],
        example: "Uma compra de R$ 200,00 no cartão é registrada como despesa. Quando os R$ 200,00 forem pagos pela conta bancária, registre a liquidação da fatura no módulo de cartões. Não crie outra despesa de R$ 200,00 na tela de transações.",
        result: "A compra permanece identificada como despesa e a conta bancária registra a saída usada para pagar a fatura, sem duplicar o gasto.",
      },
      {
        title: "Consultar pagamentos anteriores",
        steps: [
          "Abra os detalhes da fatura.",
          "Localize a seção Histórico de pagamentos.",
          "Confira a data e o valor movimentado de cada liquidação.",
          "Compare principal, juros, taxas e descontos apresentados.",
        ],
        result: "O histórico permite conferir como a fatura foi liquidada ao longo do tempo.",
      },
    ],
  },
  {
    id: "planejamento",
    title: "Planejamento, compromissos e metas",
    description: "Organize compromissos financeiros e acompanhe seus objetivos.",
    topics: [
      "Contas a pagar e receber",
      "Despesas recorrentes",
      "Parcelas e compromissos",
      "Agenda mensal",
      "Cadastro e acompanhamento de metas",
    ],
    sections: [
      {
        title: "Contas a pagar e receber",
        paragraphs: [
          "A área Contas a pagar e receber reúne obrigações financeiras que precisam ser acompanhadas. Ela ajuda a visualizar compromissos e seus estados.",
        ],
        steps: [
          "Acesse Contas a pagar e receber.",
          "Consulte os compromissos apresentados.",
          "Utilize os filtros disponíveis para localizar obrigações.",
          "Abra o registro para conferir os detalhes e as ações disponíveis.",
        ],
        attention: "Uma obrigação pendente não deve ser considerada paga apenas porque foi cadastrada ou apareceu na agenda.",
      },
      {
        title: "Acompanhar recorrências",
        paragraphs: [
          "Contas recorrentes ajudam a organizar compromissos repetidos. A agenda mensal também permite visualizar ocorrências e parcelas previstas.",
        ],
        steps: [
          "Acesse a área de compromissos ou transações.",
          "Confira a agenda do mês desejado.",
          "Identifique as ocorrências e seus estados.",
          "Quando realizar o pagamento, acesse a seção correspondente e registre a quitação.",
        ],
        example: "Uma conta mensal de internet pode aparecer como compromisso do mês. Depois de pagar, registre o pagamento na área de contas recorrentes.",
        result: "O compromisso e sua situação de pagamento poderão ser acompanhados no sistema.",
      },
      {
        title: "Acompanhar parcelas",
        paragraphs: [
          "Os planos parcelados possuem uma área de acompanhamento. Nela é possível consultar parcelas e registrar pagamentos conforme as opções disponíveis.",
        ],
        steps: [
          "Abra a seção de planos parcelados.",
          "Localize o plano e a parcela desejada.",
          "Confira o valor e a data.",
          "Selecione a ação de pagamento.",
          "Informe a data e a forma de pagamento solicitadas.",
          "Confirme após revisar os dados.",
        ],
        attention: "A agenda mensal é uma visão de acompanhamento. Para registrar a quitação, utilize a ação de pagamento da parcela ou do compromisso.",
      },
      {
        title: "Criar uma meta financeira",
        steps: [
          "Acesse Metas financeiras.",
          "Selecione Nova meta financeira.",
          "Informe os dados solicitados para identificar o objetivo.",
          "Defina o valor desejado e os demais parâmetros disponíveis.",
          "Salve e acompanhe a evolução da meta.",
        ],
        example: "Uma meta de R$ 3.000,00 pode representar uma reserva planejada. Acompanhe o progresso e atualize os valores conforme a organização financeira.",
        result: "A meta ficará disponível para consulta e acompanhamento.",
        attention: "Uma meta é um objetivo de planejamento. Ela não representa automaticamente uma transferência ou movimentação bancária.",
      },
    ],
  },
  {
    id: "categorias-relatorios",
    title: "Categorias e histórico financeiro",
    description: "Organize lançamentos e consulte registros para entender sua evolução financeira.",
    topics: [
      "Categorias financeiras",
      "Tipos de categoria",
      "Subcategorias",
      "Organização dos lançamentos",
      "Consulta do histórico",
      "Conferência de movimentações",
    ],
    sections: [
      {
        title: "Organizar categorias",
        paragraphs: [
          "Categorias ajudam a classificar receitas e despesas. Uma boa organização facilita a pesquisa e a compreensão dos lançamentos.",
        ],
        steps: [
          "Acesse Categorias.",
          "Escolha o tipo de categoria correspondente.",
          "Selecione Nova categoria.",
          "Informe um nome claro e objetivo.",
          "Salve e confira se a categoria aparece na listagem.",
        ],
        example: "Você pode utilizar categorias como Moradia, Alimentação, Transporte e Saúde para organizar despesas.",
        result: "As categorias cadastradas poderão ser utilizadas nos lançamentos compatíveis.",
      },
      {
        title: "Utilizar subcategorias",
        paragraphs: [
          "Quando o cadastro oferecer subcategorias, utilize-as para detalhar uma categoria principal sem criar classificações excessivamente parecidas.",
        ],
        example: "Dentro de Alimentação, subcategorias como Mercado e Restaurantes podem ajudar a separar tipos de gasto.",
        attention: "Mantenha nomes consistentes. Muitas categorias semelhantes dificultam a pesquisa e a comparação dos registros.",
      },
      {
        title: "Consultar o histórico",
        steps: [
          "Acesse Histórico no menu.",
          "Utilize os filtros disponíveis para localizar os registros.",
          "Confira datas, descrições, valores e demais informações.",
          "Abra os detalhes quando precisar investigar uma movimentação.",
        ],
        result: "Você terá acesso aos registros históricos disponíveis para o ambiente e para suas permissões.",
      },
      {
        title: "Conferir divergências",
        steps: [
          "Identifique a conta ou movimentação que deseja conferir.",
          "Compare o saldo com os lançamentos registrados.",
          "Verifique se há receitas, despesas ou transferências ausentes ou duplicadas.",
          "Confira também pagamentos de faturas e compromissos.",
          "Corrija o registro na área responsável, quando necessário.",
        ],
        attention: "O módulo Relatórios ainda não está disponível. Para consultas, utilize os recursos implementados de transações, contas, Dashboard e Histórico.",
      },
    ],
  },
  {
    id: "gestao-familiar",
    title: "Gestão familiar, usuários e configurações",
    description: "Conheça os recursos de organização familiar, membros e preferências do ambiente.",
    topics: [
      "Ambiente familiar e seus membros",
      "Usuários e permissões",
      "Perfil",
      "Configurações",
      "Acesso e segurança",
    ],
    sections: [
      {
        title: "Organização familiar",
        paragraphs: [
          "O ambiente familiar permite organizar informações financeiras compartilhadas entre os membros autorizados.",
          "O acesso aos dados depende da participação do usuário no ambiente e das permissões atribuídas.",
        ],
        steps: [
          "Confira o ambiente ativo no cabeçalho.",
          "Verifique se está trabalhando no contexto familiar correto.",
          "Utilize os módulos financeiros conforme as permissões disponíveis.",
        ],
      },
      {
        title: "Membros e permissões",
        steps: [
          "Acesse as opções de membros ou usuários disponíveis para sua conta.",
          "Consulte a lista de participantes do ambiente.",
          "Confira as informações e permissões apresentadas.",
          "Quando tiver autorização, utilize as ações disponíveis para administrar os membros.",
        ],
        attention: "Nem todo usuário pode administrar membros ou permissões. Algumas ações dependem do papel atribuído no ambiente.",
      },
      {
        title: "Perfil e configurações",
        steps: [
          "Acesse Perfil para consultar as informações da sua conta.",
          "Acesse Configurações para visualizar as preferências disponíveis.",
          "Revise os dados antes de salvar qualquer alteração.",
          "Depois de alterar uma preferência, confira se o sistema passou a exibir o comportamento esperado.",
        ],
      },
      {
        title: "Segurança e boas práticas",
        steps: [
          "Utilize uma senha pessoal e não a compartilhe.",
          "Não permita que outras pessoas utilizem sua sessão autenticada.",
          "Confira o ambiente ativo antes de registrar informações.",
          "Revise os dados antes de confirmar operações financeiras.",
          "Encerre sua sessão ao utilizar um dispositivo compartilhado.",
        ],
        result: "Esses cuidados ajudam a proteger o acesso e a manter a organização dos dados financeiros.",
      },
    ],
  },
];
