const portfolioTechnology = (() => {
  'use strict';
  const dependencies = {
    react: ['React', 'library'], vue: ['Vue', 'framework'], '@angular/core': ['Angular', 'framework'],
    express: ['Express.js', 'framework'], next: ['Next.js', 'framework'], vite: ['Vite', 'tool'],
    typescript: ['TypeScript', 'language'], 'laravel/framework': ['Laravel', 'framework'],
    flask: ['Flask', 'framework'], django: ['Django', 'framework'], fastapi: ['FastAPI', 'framework'],
    pg: ['PostgreSQL', 'database'], mysql2: ['MySQL', 'database'], mongodb: ['MongoDB', 'database'],
    mongoose: ['MongoDB', 'database'], mssql: ['SQL Server', 'database'], psycopg: ['PostgreSQL', 'database'],
  };

  function priority(path) {
    const file = path.split('/').pop();
    if (/^(package\.json|composer\.json|pubspec\.yaml|requirements\.txt|pyproject\.toml)$|\.csproj$/i.test(file)) return 1;
    return 0;
  }

  function detect(languages, paths, manifests) {
    const found = new Map();
    function add(name, category, source) {
      if (!found.has(name)) found.set(name, { name, category, source });
    }
    function addDependency(name) {
      const key = name.toLowerCase().replace(/^mongodb-driver$/, 'mongodb');
      if (Object.hasOwn(dependencies, key)) add(...dependencies[key], 'dependency');
      if (key === 'express') add('Node.js', 'runtime', 'dependency');
    }
    for (const { name } of languages) add(name, 'language', 'github');
    for (const path of paths) {
      const file = path.split('/').pop().toLowerCase();
      if (/^dockerfile(?:\.|$)|^(?:docker-)?compose\.ya?ml$/.test(file)) add('Docker', 'tool', 'configuration');
      if (/^vite\.config\.[cm]?[jt]s$/.test(file)) add('Vite', 'tool', 'configuration');
      if (/^next\.config\.[cm]?[jt]s$/.test(file)) add('Next.js', 'framework', 'configuration');
      if (file === 'angular.json') add('Angular', 'framework', 'configuration');
      if (file === 'pom.xml') add('Maven', 'tool', 'configuration');
      if (file === 'cmakelists.txt') add('CMake', 'tool', 'configuration');
      for (const [extension, language] of Object.entries({
        html: 'HTML', css: 'CSS', js: 'JavaScript', ts: 'TypeScript', cs: 'C#', cpp: 'C++',
        java: 'Java', py: 'Python', php: 'PHP', sql: 'SQL', dart: 'Dart',
      })) {
        if (file.endsWith('.' + extension)) add(language, 'language', 'configuration');
      }
    }
    for (const { path, text } of manifests) {
      const file = path.split('/').pop();
      if (file === 'package.json' || file === 'composer.json') {
        try {
          const manifest = JSON.parse(text);
          for (const field of ['dependencies', 'devDependencies', 'require', 'require-dev']) {
            for (const name of Object.keys(manifest[field] || {})) addDependency(name);
          }
          if (file === 'composer.json' && manifest.require?.php) add('PHP', 'language', 'dependency');
        } catch {}
      } else if (file.endsWith('.csproj')) {
        add('C#', 'language', 'configuration');
        if (/<Project\s+[^>]*\bSdk\s*=\s*['"]Microsoft\.NET\.Sdk\.Web['"]/i.test(text)) add('ASP.NET Core', 'framework', 'dependency');
        if (/<PackageReference\s+[^>]*\bInclude\s*=\s*['"]Microsoft\.EntityFrameworkCore(?:\.[\w.]+)?['"]/i.test(text)) add('Entity Framework Core', 'library', 'dependency');
        if (/<PackageReference\s+[^>]*Include\s*=\s*['"]Microsoft\.EntityFrameworkCore\.SqlServer['"]/i.test(text)) add('SQL Server', 'database', 'dependency');
        if (/<PackageReference\s+[^>]*Include\s*=\s*['"]Npgsql\.EntityFrameworkCore\.PostgreSQL['"]/i.test(text)) add('PostgreSQL', 'database', 'dependency');
      } else if (file === 'pubspec.yaml') {
        add('Dart', 'language', 'configuration');
        if (/^ {2}flutter:\s*\n +sdk:\s*flutter\b/m.test(text)) add('Flutter', 'framework', 'dependency');
      } else if (file === 'requirements.txt') {
        for (const line of text.split(/\r?\n/)) {
          const dependency = line.match(/^\s*([\w-]+)\s*(?=[=<>~!;\[#]|$)/)?.[1];
          if (dependency) addDependency(dependency);
        }
      } else if (file === 'pyproject.toml') {
        const project = text.match(/^\[project\]\s*$([\s\S]*?)(?=^\[|(?![\s\S]))/m)?.[1];
        const requirements = project?.match(/^dependencies\s*=\s*\[([^\]]*)\]/m)?.[1] || '';
        for (const match of requirements.matchAll(/['"]([\w-]+)/g)) addDependency(match[1]);
      }
    }
    return [...found.values()];
  }

  return { detect, priority };
})();
