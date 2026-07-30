# 🍹 Base Drinks Hub - Frontend

Dashboard administrativo da plataforma **Base Drinks Hub**, desenvolvido para monitoramento e controle dos totens inteligentes de drinks em tempo real.

---

## 📖 Sobre o projeto

O Base Drinks Hub é uma solução IoT desenvolvida para automatizar e gerenciar totens inteligentes de drinks.

Este repositório contém o dashboard administrativo responsável pela visualização e controle dos dispositivos ESP32, comunicação em tempo real  e gestão completa da operação.

A versão pública foi preparada para fins de demonstração e portfólio. Algumas funcionalidades e integrações proprietárias utilizadas em produção foram omitidas para preservar a propriedade intelectual do projeto.

---

## 🚀 Funcionalidades

- Autenticação JWT
- Gerenciamento de usuários e permissões
- Dashboard em tempo real
- Monitoramento de dispositivos ESP32
- Controle de reservatórios
- Configuração remota dos totens
- Gerenciamento de eventos
- Histórico de logs operacionais
- Sistema de alertas
- Localização dos dispositivos
- PWA (Progressive Web App)
- Layout responsivo mobile/desktop

---

## 🛠 Tecnologias

- React
- Vite
- Tailwind CSS
- Socket.IO Client
- Zustand
- React Query
- React Router
- Axios

---

## 📂 Estrutura

```
src/
├── components/
├── lib/
├── pages/
└── store/
```

---

## 📸 Interface

### Dashboard

![Dashboard](docs/dashboard.png)

### Login

![Login](docs/login.png)

### Dispositivos

![Devices](docs/devices.png)

---

## ⚙️ Configuração

Clone o projeto

```bash
git clone https://github.com/rronne/base-drinks-hub-frontend.git
```

Instale as dependências

```bash
npm install
```

Crie o arquivo `.env`

```bash
cp .env.example .env
```

Inicie o servidor

```bash
npm run dev
```

---

## 🔐 Variáveis de ambiente

```env
VITE_API_URL=http://localhost:3001
```

---

## 🔒 Segurança

Esta versão pública possui remoção de:

- Credenciais
- Tokens
- URLs privadas
- Configurações de produção
- Informações sensíveis

---

## 📄 Licença

Este projeto está licenciado sob a licença MIT.

---

## 👨‍💻 Autor

**Rogério Ronne**

Full Stack & IoT Developer

---

⭐ Caso este projeto tenha sido útil, considere deixar uma estrela no repositório.