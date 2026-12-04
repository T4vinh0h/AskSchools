# Script SQL do Sistema Acadêmico

Esta pasta contém o script SQL completo para configurar e popular o banco de dados do sistema acadêmico.

## Arquivo

### banco_completo.sql
**Script único com tudo:**
- Criação do banco `escola_electron_simples`
- Criação das tabelas: `usuarios`, `alunos`, `cursos`, `matriculas`
- Definição de chaves estrangeiras e restrições
- Criação do usuário `escola_app` com permissões
- Inserção do usuário admin (admin / Aula#123)
- Inserção de 192 alunos
- Inserção de 13 cursos
- Inserção de matrículas (191 alunos distribuídos, Bruno apenas no curso 1)
- Verificação dos dados inseridos

## Como Executar

### Via linha de comando:
```bash
mysql -u escola_app -p escola_electron_simples < Data\banco_completo.sql
```

Senha: `EscolaDB#2026!`

### Via cliente MySQL:
```sql
USE escola_electron_simples;
source C:\Users\OTAVIOAZEVEDODOSSANT\Documents\GitHub\AskSchools\Data\banco_completo.sql;
```

## Resultado Esperado

Após executar o script:
- 192 alunos cadastrados
- 13 cursos disponíveis
- 192 matrículas (1 aluno por curso em média)
- Bruno (id 2) vinculado apenas ao curso 1
- Demais alunos distribuídos nos cursos 2-13
