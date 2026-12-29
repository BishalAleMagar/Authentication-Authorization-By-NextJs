export default function HomePage() {
  return (
    <main style={{ maxWidth: 720, margin: '40px auto', fontFamily: 'system-ui, sans-serif' }}>
      <h1>Better Auth API</h1>
      <p>Authentication and role-based authorization API.</p>
      <ul>
        <li><a href="/api-docs">Swagger API documentation</a></li>
        <li><a href="/api/openapi">OpenAPI JSON</a></li>
        <li><a href="/api/health">Database health</a></li>
      </ul>
    </main>
  );
}
