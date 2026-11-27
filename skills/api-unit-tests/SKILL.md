---
name: api-unit-tests
description: Escrever ou alterar testes unitários Jest da API deste repositório, incluindo casos de uso, rotas e repositórios.
---

# Testes unitários da API

- Inspecione os testes próximos em `api/tests/unit` e as factories em `api/tests/utils/factories.ts`. Espelhe a divisão por camada e o nome da funcionalidade.
- Use Jest e uma função `makeSut()` para montar o objeto testado e seus mocks, conforme os testes existentes. Reutilize factories quando servirem ao caso; configure cenários em cada teste para manter seu comportamento explícito.
- Teste resultados observáveis, erros, autorização e limites relevantes. Verifique interações com dependências quando demonstram uma regra, como não persistir após conflito; evite apenas reproduzir a implementação.
- Teste rotas com `app.inject`, dependências injetadas e autenticação adequada; confira status e corpo, e feche o app. Para repositórios, simule o Prisma em testes unitários; não apresente esses testes como prova de constraints ou concorrência no PostgreSQL.
- Execute os testes afetados com `npm test -- --runTestsByPath <caminho>` a partir de `api/`; execute a suíte completa quando apropriado. Use testes de integração reais quando a garantia depender do banco e houver ambiente disponível.
