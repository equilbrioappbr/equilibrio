OAXO — PACOTE CONSOLIDADO

ARQUIVOS
- index.html, styles.css, app.js: aplicação web.
- firebase-config.js: configuração Firebase e UID do administrador.
- firestore.rules: regras de segurança para publicar no Firebase Console.
- sw.js, manifest.json e PNGs: PWA e ícones.

PUBLICAÇÃO
1. Faça backup do conteúdo atual do repositório GitHub.
2. Substitua os arquivos da raiz pelos arquivos deste pacote. Mantenha os nomes e a estrutura na raiz do site.
3. No Firebase Console > Firestore Database > Regras, publique o conteúdo de firestore.rules.
4. Confirme que o UID do proprietário em firebase-config.js é exatamente o mesmo UID escrito na função isAdmin() de firestore.rules. Neste pacote foi preservado o UID que já constava na configuração recebida: GigPRF8eyzexOoJjt12BbeKuniv1.
5. Em Firebase Console > Authentication > Settings > Authorized domains, confirme o domínio publicado e o domínio personalizado usado pelo OAXO.
6. Em Authentication, habilite Email/Password e Google. Para Google, configure a tela/consentimento e os domínios autorizados.
7. Abra o site em janela anônima, teste cadastro, login, recuperação de senha e login Google.
8. Entre com a conta administradora e teste publicação/edição/desativação/exclusão de solução, criação de pedido, atualização de status e entrega.
9. Entre com uma conta cliente diferente e teste pedido, leitura da entrega e confirmação de recebimento com remoção dos dados de trabalho.

FUNCIONALIDADES INCLUÍDAS
- Vitrine pública com catálogo ativo.
- Cadastro/login por e-mail e senha, login Google e recuperação de senha.
- Área autenticada do cliente, catálogo, pedidos e conta.
- Criação de pedidos com descrição inicial do cliente.
- Painel do administrador: gestão de catálogo e gestão de até 100 pedidos mais recentes.
- Atualização de status, instruções de pagamento e conteúdo de entrega pelo administrador.
- Após status Entregue, o cliente pode confirmar recebimento e apagar e-mail de contato, descrição, conteúdo de entrega e instruções de pagamento. O registro mínimo do pedido e o status são preservados.
- Layout responsivo e PWA com cache versionado.

LIMITES IMPORTANTES
- A aplicação registra pedidos; não processa Pix automaticamente, não confirma pagamento bancário e não emite nota fiscal.
- O campo de pagamento é informativo/manual. Não cadastre segredos, senhas ou dados bancários de clientes nele.
- A entrega é texto/instrução ou link fornecido pelo administrador; este pacote não inclui upload privado de arquivos nem Firebase Storage.
- Não há envio automático de e-mail/SMS/WhatsApp sobre alterações de pedido.
- As regras Firestore devem ser publicadas no projeto correto antes de usar a aplicação. A verificação visual de ADMIN_UID no navegador não substitui as regras do servidor.
- O UID administrativo preservado foi encontrado no arquivo recebido; confirme que ele pertence à conta proprietária antes de publicar regras.

TESTES TÉCNICOS EXECUTADOS NO PACOTE
- Verificação de sintaxe JavaScript (node --check).
- Verificação de existência dos arquivos referenciados no HTML e no cache PWA.
- Inspeção estática de fluxos, consultas e permissões declaradas nas regras.

A publicação no GitHub/Firebase e testes reais de autenticação/Firestore dependem de acesso à conta e devem ser executados no ambiente do proprietário; não são simulados como concluídos por este pacote.
