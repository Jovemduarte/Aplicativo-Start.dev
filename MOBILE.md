# Aplicativo móvel Start.dev

O projeto usa Capacitor para abrir a aplicação Flask existente em um app Android/iOS. Para publicação, o backend precisa estar em uma URL HTTPS estável; para teste local em Android, use as instruções de rede local abaixo.

## Experiência para celular

Em telas estreitas, a navegação lateral é substituída por uma barra inferior com cinco áreas: Início, Trilhas, Perfil, Baixar app e Comunidade. Os cartões e controles têm áreas de toque maiores, e as trilhas são organizadas em duas colunas. Transições de tela, realce da navegação e movimentos decorativos deixam a interface mais dinâmica. A preferência do aparelho por movimento reduzido desativa essas animações.

Ao abrir no celular, uma tela de carregamento com a marca Start.dev fica visível enquanto a interface inicia. Se a conexão demorar mais de 15 segundos, aparece uma opção para tentar novamente. As telas continuam sendo servidas pelo Flask; mantenha o servidor acessível pelo celular durante o teste e atualize a página após mudanças no frontend.

Após entrar na conta, **Baixar aplicativo** fica disponível na navegação lateral e na barra inferior do celular. Em aparelhos Android, a opção abre a ficha do Start.dev no Google Play (`com.startdev.app`). A ficha precisa estar publicada com esse identificador para que a pessoa consiga instalar o app. No iOS, o botão mantém as instruções para adicionar o app à tela inicial.

## Revisão espaçada

Depois de concluir uma lição, o início agenda uma revisão para o dia seguinte. Ao acertar uma revisão já vencida, o próximo intervalo aumenta progressivamente para 3, 7, 14 e 30 dias. A atividade reutiliza o exercício da lição para a pessoa tentar recuperar o que aprendeu antes de consultar o conteúdo. Os intervalos são uma regra simples do app, não uma prescrição personalizada. A pesquisa sobre prática distribuída inclui a revisão quantitativa de Cepeda et al. (2006): https://doi.org/10.1037/0033-2909.132.3.354.

O agendamento é salvo junto ao progresso no armazenamento local do navegador/aparelho; não há sincronização entre dispositivos.

## Testar em um celular Android na mesma rede

1. No computador, abra o PowerShell e inicie o Flask aceitando conexões da rede local:

   ```powershell
   $env:FLASK_HOST = "0.0.0.0"
   python app.py
   ```

2. Execute `ipconfig` em outro PowerShell e anote o IPv4 do adaptador Wi-Fi do computador.
3. No celular, conecte-se à mesma rede Wi-Fi. Em outro PowerShell, configure o endereço local do computador e habilite HTTP somente para esse teste:

   ```powershell
   $env:CAPACITOR_SERVER_URL = "http://192.168.1.25:5000"
   $env:CAPACITOR_DEV_HTTP = "1"
   ```

   Substitua `192.168.1.25` pelo IPv4 encontrado no passo anterior. Se o Windows solicitar, permita o acesso do Python à rede privada.
4. Na primeira configuração, adicione a plataforma Android e sincronize:

   ```powershell
   npm run mobile:add:android
   npm run mobile:sync
   npm run mobile:open:android
   ```

   Nas próximas atualizações, basta executar `npm run mobile:sync` e recarregar ou reabrir o app. Se o Android Studio solicitar o SDK, configure-o pelo SDK Manager; o local padrão do Windows é `%LOCALAPPDATA%\Android\Sdk`. Instale os componentes recomendados antes de compilar.

O telefone precisa conseguir acessar `http://<IPv4-do-computador>:5000` no navegador. Mantenha o servidor Flask em execução enquanto testa. HTTP e `CAPACITOR_DEV_HTTP=1` são apenas para desenvolvimento local; não publique um app configurado dessa forma.

## Preparar para publicação

Publique o Flask em uma URL HTTPS estável. Em um PowerShell, configure a URL pública e execute os comandos Capacitor sem habilitar o modo HTTP:

```powershell
$env:CAPACITOR_SERVER_URL = "https://app.seudominio.com"
npm install
npm run mobile:add:android
npm run mobile:sync
npm run mobile:open:android
```

Para iOS, em macOS com Xcode:

```powershell
npm run mobile:add:ios
npm run mobile:sync
npm run mobile:open:ios
```

O projeto iOS exige macOS e Xcode para compilar e enviar à App Store. Android exige Android Studio e uma conta Google Play Console. Os arquivos de assinatura, identificadores finais, política de privacidade e materiais das lojas também precisam ser configurados antes de uma publicação.

## Cadastro em React Native (Expo)

Há um app Expo separado em `mobile-react-native` com telas nativas de cadastro e confirmação por código. Ele usa a API JSON do mesmo servidor Flask. No PowerShell, configure a URL pública HTTPS (ou o endereço local do servidor durante o teste) e inicie o Expo:

```powershell
Set-Location mobile-react-native
$env:EXPO_PUBLIC_API_URL = "https://app.seudominio.com"
npm run start
```

O cadastro usa `POST /api/cadastro` com `nome`, `email`, `senha` e `confirmar_senha`; depois, a tela envia `email` e `codigo` para `POST /api/verificar-email`. O backend precisa estar acessível pelo aparelho e ter as variáveis SMTP de envio configuradas.

## Envio de e-mail
O cadastro também exige confirmação por um código de seis dígitos enviado ao e-mail informado. Configure `FLASK_SECRET_KEY`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` e `SMTP_SENDER` para habilitar o envio e manter as confirmações válidas após reinícios do servidor. O código expira em 15 minutos e tem limite de cinco tentativas; a conta só é criada após a confirmação.

## Recuperação de senha

O reset só funciona com e-mail verificado por token. Configure no servidor `FLASK_SECRET_KEY`, `PUBLIC_APP_URL` (HTTPS), `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD` e `SMTP_SENDER`. Sem esses dados, a recuperação permanece desativada em vez de permitir troca de senha apenas pelo endereço de e-mail.

O Flask carrega essas configurações do `.env` na raiz do projeto ou do ambiente do processo. Para Gmail, use `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, seu endereço em `SMTP_USERNAME` e `SMTP_SENDER`, e uma senha de app em `SMTP_PASSWORD` (não a senha normal da conta). `PUBLIC_APP_URL` deve ser o endereço HTTPS público do servidor, pois o link precisa abrir para quem solicitou a recuperação.

## Limite atual

O teste local em Android não substitui a publicação do servidor em HTTPS. A configuração remota permite validar a experiência nos aparelhos; ela não certifica o app para aprovação nas lojas. A arquitetura atual renderiza as telas pelo Flask, então uma eventual exigência das lojas por conteúdo web empacotado localmente exigirá separar o frontend do backend antes da publicação.
