function login() {
  const email = document.getElementById('email').value
  const senha = document.getElementById('senha').value

  const apiBase = window.location.origin === 'http://localhost:3000'
    ? ''
    : 'http://localhost:3000'

  fetch(`${apiBase}/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ email, senha })
  })
  .then(async res => {
    const text = await res.text()
    const data = text ? JSON.parse(text) : {}

    if (!res.ok) {
      throw new Error(data.mensagem || 'Erro ao fazer login')
    }
    return data
  })
  .then(data => {
    if (data.usuario) {
      localStorage.setItem('perfil', data.usuario.perfil)
      localStorage.setItem('nome', data.usuario.nome)
      localStorage.setItem('id', data.usuario.id)

      if (data.usuario.perfil === 'superadmin') {
        window.location.href = `${apiBase}/admin/dashboard_admin.html`
      } else if (data.usuario.perfil === 'coordenador') {
        window.location.href = `${apiBase}/coordenador/dashboard_coordenador.html`
      } else {
        window.location.href = `${apiBase}/aluno/dashboard_aluno.html`
      }
    } else {
      alert(data.mensagem)
    }
  })
  .catch(err => {
    console.error(err)
    alert(err.message || 'Erro ao conectar com o servidor')
  })
}
