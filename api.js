const API_BASE = window.location.origin === 'http://localhost:3000'
  ? ''
  : 'http://localhost:3000'

function getPerfil() {
  return localStorage.getItem('perfil') || ''
}

function getNome() {
  return localStorage.getItem('nome') || ''
}

function logout() {
  localStorage.removeItem('perfil')
  localStorage.removeItem('nome')
  localStorage.removeItem('id')
  window.location.href = `${API_BASE}/index.html`
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, options)
  const text = await response.text()
  const data = text ? JSON.parse(text) : null

  if (!response.ok) {
    throw new Error((data && data.mensagem) || 'Erro ao conectar com o backend')
  }

  return data
}

function setUserLabels(defaultLabel) {
  const nome = getNome() || defaultLabel
  document.querySelectorAll('.user span, .user-pill').forEach(element => {
    element.textContent = nome
  })
}

function setupLogoutButton() {
  const topbar = document.querySelector('.topbar')
  if (!topbar || document.querySelector('.btn-logout')) return

  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'btn-logout'
  button.textContent = 'Sair'
  button.addEventListener('click', logout)
  topbar.appendChild(button)
}

function setMetricCards(values) {
  document.querySelectorAll('.metric-card p, .stat-card strong').forEach((element, index) => {
    if (values[index] !== undefined) {
      element.textContent = values[index]
    }
  })
}

function statusClass(status) {
  const value = String(status || '').toLowerCase()
  if (value.includes('pendente')) return 'pending'
  if (value.includes('reprov') || value.includes('inativo')) return 'inactive'
  return 'active'
}

function statusLabel(status) {
  const value = String(status || '').toLowerCase()
  if (value === 'inativo') return 'Inativo'
  if (value === 'ativo') return 'Ativo'
  if (value === 'aprovado') return 'Aprovado'
  if (value === 'reprovado') return 'Reprovado'
  if (value === 'pendente') return 'Pendente'
  return status || '-'
}

function findCursoName(cursos, cursoId) {
  const curso = cursos.find(item => Number(item.id) === Number(cursoId))
  return curso ? curso.nome : '-'
}

function emptyRow(colspan, text) {
  return `<tr><td colspan="${colspan}">${text}</td></tr>`
}

function uploadUrl(fileName) {
  return `${API_BASE}/uploads/${encodeURIComponent(fileName)}`
}

function formatDate(value) {
  const date = value ? new Date(value) : new Date()
  if (Number.isNaN(date.getTime())) return new Date().toLocaleDateString('pt-BR')
  return date.toLocaleDateString('pt-BR')
}

function tableBody() {
  return document.querySelector('tbody')
}

function normalizeText(value) {
  return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
}

async function loadAdminDashboard() {
  setUserLabels('Super Admin')
  const perfil = getPerfil() || 'superadmin'
  const [metricas, alunos, cursos] = await Promise.all([
    apiRequest(`/metricas?perfil=${perfil}`),
    apiRequest('/alunos'),
    apiRequest('/cursos')
  ])

  setMetricCards([
    metricas.totalAlunos || 0,
    metricas.totalCursos || 0,
    metricas.totalCoordenadores || 0,
    '-'
  ])

  const tbody = tableBody()
  tbody.innerHTML = alunos.length
    ? alunos.slice(-5).reverse().map(aluno => `
      <tr>
        <td>${aluno.nome}</td>
        <td>${findCursoName(cursos, aluno.cursoId)}</td>
        <td><span class="status active">Ativo</span></td>
      </tr>
    `).join('')
    : emptyRow(3, 'Nenhum aluno cadastrado')
}

async function loadAdminCursos() {
  setUserLabels('Super Admin')
  const perfil = getPerfil() || 'superadmin'
  const cursos = await apiRequest('/cursos')
  const tbody = tableBody()
  const searchInput = document.getElementById('course-search')
  const formPanel = document.getElementById('course-form-panel')
  const form = document.getElementById('course-form')
  const title = document.getElementById('course-form-title')
  const courseId = document.getElementById('course-id')
  const courseName = document.getElementById('course-name')
  const courseCategory = document.getElementById('course-category')
  const courseInstructor = document.getElementById('course-instructor')
  const courseStatus = document.getElementById('course-status')

  function openForm(curso = null) {
    formPanel.hidden = false
    title.textContent = curso ? 'Editar curso' : 'Novo curso'
    courseId.value = curso ? curso.id : ''
    courseName.value = curso ? curso.nome : ''
    courseCategory.value = curso ? curso.categoria || '' : ''
    courseInstructor.value = curso ? curso.instrutor || '' : ''
    courseStatus.value = curso ? curso.status || 'ativo' : 'ativo'
    courseName.focus()
  }

  function closeForm() {
    formPanel.hidden = true
    form.reset()
    courseId.value = ''
    title.textContent = 'Novo curso'
  }

  function renderCursos(lista) {
    tbody.innerHTML = lista.length
      ? lista.map(curso => `
        <tr>
          <td>
            <strong>${curso.nome}</strong>
            <span>ID ${curso.id}</span>
          </td>
          <td>${curso.categoria || '-'}</td>
          <td>${curso.instrutor || '-'}</td>
          <td><span class="status ${curso.status === 'inativo' ? 'inactive' : 'active'}">${curso.status === 'inativo' ? 'Inativo' : 'Ativo'}</span></td>
          <td class="actions">
            <button class="btn-edit" type="button" data-action="edit" data-id="${curso.id}">Editar</button>
            <button class="btn-delete" type="button" data-action="delete" data-id="${curso.id}">Excluir</button>
          </td>
        </tr>
      `).join('')
      : emptyRow(5, 'Nenhum curso encontrado')
  }

  function applySearch() {
    const term = normalizeText(searchInput.value)
    const filtered = cursos.filter(curso => {
      return [
        curso.nome,
        curso.categoria,
        curso.instrutor,
        curso.status
      ].some(value => normalizeText(value).includes(term))
    })

    renderCursos(filtered)
  }

  renderCursos(cursos)

  document.getElementById('open-course-form')?.addEventListener('click', () => openForm())
  document.getElementById('cancel-course-form')?.addEventListener('click', closeForm)

  searchInput?.addEventListener('input', applySearch)

  tbody.addEventListener('click', async event => {
    const button = event.target.closest('button[data-action]')
    if (!button) return

    const id = Number(button.dataset.id)
    const curso = cursos.find(item => Number(item.id) === id)
    const action = button.dataset.action

    if (action === 'edit' && curso) {
      openForm(curso)
    }

    if (action === 'delete' && curso && confirm(`Excluir o curso "${curso.nome}"?`)) {
      await apiRequest(`/cursos/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ perfil })
      })

      window.location.reload()
    }
  })

  form?.addEventListener('submit', async event => {
    event.preventDefault()

    const id = courseId.value
    const payload = {
      nome: courseName.value.trim(),
      categoria: courseCategory.value.trim(),
      instrutor: courseInstructor.value.trim(),
      status: courseStatus.value,
      perfil
    }

    await apiRequest(id ? `/cursos/${id}` : '/cursos', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })

    closeForm()
    window.location.reload()
  })
}

async function loadAdminCoordenadores() {
  setUserLabels('Super Admin')
  const perfil = getPerfil() || 'superadmin'
  const [coordenadores, cursos] = await Promise.all([
    apiRequest('/coordenadores'),
    apiRequest('/cursos')
  ])
  const tbody = tableBody()
  const searchInput = document.getElementById('coordinator-search')
  const formPanel = document.getElementById('coordinator-form-panel')
  const form = document.getElementById('coordinator-form')
  const title = document.getElementById('coordinator-form-title')
  const coordinatorId = document.getElementById('coordinator-id')
  const coordinatorName = document.getElementById('coordinator-name')
  const coordinatorEmail = document.getElementById('coordinator-email')
  const coordinatorCourse = document.getElementById('coordinator-course')
  const coordinatorStatus = document.getElementById('coordinator-status')

  coordinatorCourse.innerHTML = cursos.length
    ? cursos.map(curso => `<option value="${curso.id}">${curso.nome}</option>`).join('')
    : '<option value="">Cadastre um curso primeiro</option>'

  function openForm(coordenador = null) {
    formPanel.hidden = false
    title.textContent = coordenador ? 'Editar coordenador' : 'Novo coordenador'
    coordinatorId.value = coordenador ? coordenador.id : ''
    coordinatorName.value = coordenador ? coordenador.nome : ''
    coordinatorEmail.value = coordenador ? coordenador.email : ''
    coordinatorCourse.value = coordenador ? (coordenador.cursosIds || [])[0] || '' : coordinatorCourse.value
    coordinatorStatus.value = coordenador ? coordenador.status || 'ativo' : 'ativo'
    coordinatorName.focus()
  }

  function closeForm() {
    formPanel.hidden = true
    form.reset()
    coordinatorId.value = ''
    title.textContent = 'Novo coordenador'
  }

  function renderCoordenadores(lista) {
    tbody.innerHTML = lista.length
      ? lista.map(coordenador => `
        <tr>
          <td>${coordenador.nome}</td>
          <td>${coordenador.email}</td>
          <td>${(coordenador.cursosIds || []).map(id => findCursoName(cursos, id)).join(', ') || '-'}</td>
          <td><span class="status ${coordenador.status === 'inativo' ? 'inactive' : 'active'}">${coordenador.status === 'inativo' ? 'Inativo' : 'Ativo'}</span></td>
          <td class="actions">
            <button class="btn-edit" type="button" data-action="edit" data-id="${coordenador.id}">Editar</button>
            <button class="btn-delete" type="button" data-action="delete" data-id="${coordenador.id}">Excluir</button>
          </td>
        </tr>
      `).join('')
      : emptyRow(5, 'Nenhum coordenador encontrado')
  }

  function applySearch() {
    const term = normalizeText(searchInput.value)
    const filtered = coordenadores.filter(coordenador => {
      const cursoNome = (coordenador.cursosIds || []).map(id => findCursoName(cursos, id)).join(' ')

      return [
        coordenador.nome,
        coordenador.email,
        cursoNome,
        coordenador.status
      ].some(value => normalizeText(value).includes(term))
    })

    renderCoordenadores(filtered)
  }

  renderCoordenadores(coordenadores)

  document.getElementById('open-coordinator-form')?.addEventListener('click', () => openForm())
  document.getElementById('cancel-coordinator-form')?.addEventListener('click', closeForm)
  searchInput?.addEventListener('input', applySearch)

  tbody.addEventListener('click', async event => {
    const button = event.target.closest('button[data-action]')
    if (!button) return

    const id = Number(button.dataset.id)
    const coordenador = coordenadores.find(item => Number(item.id) === id)
    const action = button.dataset.action

    if (action === 'edit' && coordenador) {
      openForm(coordenador)
    }

    if (action === 'delete' && coordenador && confirm(`Excluir o coordenador "${coordenador.nome}"?`)) {
      await apiRequest(`/coordenadores/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ perfil })
      })

      window.location.reload()
    }
  })

  form?.addEventListener('submit', async event => {
    event.preventDefault()

    const id = coordinatorId.value
    const payload = {
      nome: coordinatorName.value.trim(),
      email: coordinatorEmail.value.trim(),
      cursoId: Number(coordinatorCourse.value),
      status: coordinatorStatus.value,
      perfil
    }

    await apiRequest(id ? `/coordenadores/${id}` : '/coordenadores', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })

    closeForm()
    window.location.reload()
  })
}

async function loadCoordinatorDashboard() {
  setUserLabels('Coordenador')
  const perfil = getPerfil() || 'coordenador'
  const [metricas, certificados, alunos, cursos] = await Promise.all([
    apiRequest(`/metricas?perfil=${perfil}`),
    apiRequest(`/certificados?perfil=${perfil}`),
    apiRequest('/alunos'),
    apiRequest('/cursos')
  ])

  setMetricCards([
    metricas.totalAlunos || 0,
    metricas.totalCursos || 0,
    certificados.filter(item => item.status === 'pendente').length
  ])

  const tbody = tableBody()
  tbody.innerHTML = certificados.length
    ? certificados.slice(-5).reverse().map(certificado => {
      const aluno = alunos.find(item => Number(item.id) === Number(certificado.alunoId))
      return `
        <tr>
          <td>${aluno ? aluno.nome : '-'}</td>
          <td>${findCursoName(cursos, certificado.cursoId)}</td>
          <td><span class="status ${statusClass(certificado.status)}">${certificado.status}</span></td>
        </tr>
      `
    }).join('')
    : emptyRow(3, 'Nenhuma submissao encontrada')
}

async function loadCoordinatorAlunos() {
  setUserLabels('Coordenador')
  const perfil = getPerfil() || 'coordenador'
  const [alunos, cursos] = await Promise.all([apiRequest('/alunos'), apiRequest('/cursos')])
  const tbody = tableBody()
  const searchInput = document.querySelector('.search')
  const formPanel = document.getElementById('student-form-panel')
  const form = document.getElementById('student-form')
  const title = document.getElementById('student-form-title')
  const studentId = document.getElementById('student-id')
  const studentName = document.getElementById('student-name')
  const studentEmail = document.getElementById('student-email')
  const studentCourse = document.getElementById('student-course')
  const studentStatus = document.getElementById('student-status')

  studentCourse.innerHTML = cursos.length
    ? cursos.map(curso => `<option value="${curso.id}">${curso.nome}</option>`).join('')
    : '<option value="">Cadastre um curso primeiro</option>'

  function openForm(aluno = null) {
    formPanel.hidden = false
    title.textContent = aluno ? 'Editar aluno' : 'Novo aluno'
    studentId.value = aluno ? aluno.id : ''
    studentName.value = aluno ? aluno.nome : ''
    studentEmail.value = aluno ? aluno.email : ''
    studentCourse.value = aluno ? aluno.cursoId : studentCourse.value
    studentStatus.value = aluno ? aluno.status || 'ativo' : 'ativo'
    studentName.focus()
  }

  function closeForm() {
    formPanel.hidden = true
    form.reset()
    studentId.value = ''
    title.textContent = 'Novo aluno'
  }

  function renderAlunos(lista) {
    tbody.innerHTML = lista.length
      ? lista.map(aluno => `
        <tr>
          <td><div class="person"><div class="avatar"></div>${aluno.nome}</div></td>
          <td>${aluno.email}</td>
          <td>${findCursoName(cursos, aluno.cursoId)}</td>
          <td><span class="status ${statusClass(aluno.status || 'ativo')}">${statusLabel(aluno.status || 'ativo')}</span></td>
          <td class="actions">
            <button class="btn-edit" type="button" data-action="edit" data-id="${aluno.id}">Editar</button>
            <button class="btn-delete" type="button" data-action="delete" data-id="${aluno.id}">Excluir</button>
          </td>
        </tr>
      `).join('')
      : emptyRow(5, 'Nenhum aluno encontrado')
  }

  function applySearch() {
    const term = normalizeText(searchInput.value)
    const filtered = alunos.filter(aluno => {
      return [
        aluno.nome,
        aluno.email,
        findCursoName(cursos, aluno.cursoId),
        aluno.status || 'ativo'
      ].some(value => normalizeText(value).includes(term))
    })

    renderAlunos(filtered)
  }

  renderAlunos(alunos)

  document.getElementById('open-student-form')?.addEventListener('click', () => openForm())
  document.getElementById('cancel-student-form')?.addEventListener('click', closeForm)
  searchInput?.addEventListener('input', applySearch)

  tbody.addEventListener('click', async event => {
    const button = event.target.closest('button[data-action]')
    if (!button) return

    const id = Number(button.dataset.id)
    const aluno = alunos.find(item => Number(item.id) === id)
    const action = button.dataset.action

    if (action === 'edit' && aluno) {
      openForm(aluno)
    }

    if (action === 'delete' && aluno && confirm(`Excluir o aluno "${aluno.nome}"?`)) {
      await apiRequest(`/alunos/${id}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ perfil })
      })

      window.location.reload()
    }
  })

  form?.addEventListener('submit', async event => {
    event.preventDefault()

    const id = studentId.value
    const payload = {
      nome: studentName.value.trim(),
      email: studentEmail.value.trim(),
      cursoId: Number(studentCourse.value),
      status: studentStatus.value,
      perfil
    }

    await apiRequest(id ? `/alunos/${id}` : '/alunos', {
      method: id ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })

    closeForm()
    window.location.reload()
  })
}

async function loadCoordinatorSubmissoes() {
  setUserLabels('Coordenador')
  const perfil = getPerfil() || 'coordenador'
  const [certificados, alunos, cursos] = await Promise.all([
    apiRequest(`/certificados?perfil=${perfil}`),
    apiRequest('/alunos'),
    apiRequest('/cursos')
  ])
  const tbody = tableBody()
  const searchInput = document.getElementById('submission-search')
  const courseSelect = document.getElementById('submission-course')
  const statusSelect = document.getElementById('submission-status')
  const responsePanel = document.getElementById('response-form-panel')
  const responseForm = document.getElementById('response-form')
  const responseTitle = document.getElementById('response-form-title')
  const responseSubmissionId = document.getElementById('response-submission-id')
  const responseCourseId = document.getElementById('response-course-id')
  const responseHours = document.getElementById('response-hours')
  const responseSentDate = document.getElementById('response-sent-date')
  const responseStatus = document.getElementById('response-status')
  const responseReason = document.getElementById('response-reason')

  courseSelect.innerHTML = '<option value="">Todos os cursos</option>' + cursos
    .map(curso => `<option value="${curso.id}">${curso.nome}</option>`)
    .join('')

  function openResponseForm(certificado) {
    const aluno = alunos.find(item => Number(item.id) === Number(certificado.alunoId))

    responsePanel.hidden = false
    responseTitle.textContent = aluno ? `Responder submissao de ${aluno.nome}` : 'Responder submissao'
    responseSubmissionId.value = certificado.id
    responseCourseId.value = certificado.cursoId || ''
    responseHours.value = certificado.horas || ''
    responseSentDate.value = formatDate(certificado.dataEnvio)
    responseStatus.value = certificado.status === 'reprovado' ? 'reprovado' : 'aprovado'
    responseReason.value = certificado.motivo || ''
    responseCourseId.focus()
  }

  function closeResponseForm() {
    responsePanel.hidden = true
    responseForm.reset()
    responseSubmissionId.value = ''
    responseTitle.textContent = 'Responder submissao'
  }

  function renderSubmissoes(lista) {
    tbody.innerHTML = lista.length
      ? lista.map(certificado => {
      const aluno = alunos.find(item => Number(item.id) === Number(certificado.alunoId))
      return `
        <tr>
          <td>${aluno ? aluno.nome : '-'}</td>
          <td>${findCursoName(cursos, certificado.cursoId)}</td>
          <td>${certificado.arquivo || 'Certificado'}</td>
          <td>${formatDate(certificado.dataEnvio)}</td>
          <td>${certificado.horas || 0}h</td>
          <td><span class="status ${statusClass(certificado.status)}">${statusLabel(certificado.status)}</span></td>
          <td class="actions">
            ${certificado.arquivo
              ? `<button class="btn-view" type="button" data-action="view-file" data-id="${certificado.id}">Ver arquivo</button>`
              : ''}
            <button class="btn-approve" type="button" data-action="respond" data-id="${certificado.id}">Responder</button>
          </td>
        </tr>
      `
    }).join('')
      : emptyRow(7, 'Nenhuma submissao encontrada')
  }

  function applyFilters() {
    const term = normalizeText(searchInput.value)
    const selectedCourse = courseSelect.value
    const selectedStatus = statusSelect.value

    const filtered = certificados.filter(certificado => {
      const aluno = alunos.find(item => Number(item.id) === Number(certificado.alunoId))
      const curso = findCursoName(cursos, certificado.cursoId)
      const matchesText = [
        aluno ? aluno.nome : '',
        curso,
        certificado.arquivo,
        certificado.status,
        formatDate(certificado.dataEnvio)
      ].some(value => normalizeText(value).includes(term))
      const matchesCourse = !selectedCourse || Number(certificado.cursoId) === Number(selectedCourse)
      const matchesStatus = !selectedStatus || String(certificado.status).toLowerCase() === selectedStatus

      return matchesText && matchesCourse && matchesStatus
    })

    renderSubmissoes(filtered)
  }

  renderSubmissoes(certificados)
  searchInput?.addEventListener('input', applyFilters)
  courseSelect?.addEventListener('change', applyFilters)
  statusSelect?.addEventListener('change', applyFilters)
  document.getElementById('cancel-response-form')?.addEventListener('click', closeResponseForm)

  tbody.addEventListener('click', async event => {
    const button = event.target.closest('button[data-action]')
    if (!button) return

    const id = Number(button.dataset.id)
    const action = button.dataset.action

    if (action === 'view-file') {
      const certificado = certificados.find(item => Number(item.id) === id)
      if (certificado && certificado.arquivo) {
        window.open(uploadUrl(certificado.arquivo), '_blank', 'noopener')
      }
    }

    if (action === 'respond') {
      const certificado = certificados.find(item => Number(item.id) === id)
      if (certificado) {
        openResponseForm(certificado)
      }
    }

    if (action === 'approve') {
      await apiRequest(`/certificados/${id}/aprovar`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ perfil })
      })

      window.location.reload()
    }

    if (action === 'reject') {
      const motivo = prompt('Motivo da reprovação:')
      if (motivo === null) return

      await apiRequest(`/certificados/${id}/reprovar`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ perfil, motivo })
      })

      window.location.reload()
    }
  })

  responseForm?.addEventListener('submit', async event => {
    event.preventDefault()

    const id = responseSubmissionId.value
    const status = responseStatus.value
    const motivo = responseReason.value.trim()

    if (status === 'reprovado' && !motivo) {
      alert('Informe o motivo da reprovação')
      responseReason.focus()
      return
    }

    const payload = {
      perfil,
      cursoId: Number(responseCourseId.value),
      horas: Number(responseHours.value),
      motivo
    }

    await apiRequest(`/certificados/${id}/${status === 'aprovado' ? 'aprovar' : 'reprovar'}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    })

    closeResponseForm()
    window.location.reload()
  })
}

async function loadCoordinatorGestao() {
  setUserLabels('Coordenador')
  const [alunos, coordenadores] = await Promise.all([
    apiRequest('/alunos'),
    apiRequest('/coordenadores')
  ])
  const linhas = [
    ...alunos.map(aluno => ({ nome: aluno.nome, tipo: 'Aluno' })),
    ...coordenadores.map(coordenador => ({ nome: coordenador.nome, tipo: 'Coordenador' }))
  ]

  tableBody().innerHTML = linhas.length
    ? linhas.map(item => `
      <tr>
        <td>${item.nome}</td>
        <td>${item.tipo}</td>
        <td><span class="status active">Ativo</span></td>
        <td class="actions">
          <button class="btn-edit" type="button">Editar</button>
          <button class="btn-delete" type="button">Excluir</button>
        </td>
      </tr>
    `).join('')
    : emptyRow(4, 'Nenhum registro encontrado')
}

async function loadAlunoCursos() {
  const cursos = await apiRequest('/cursos')
  const grid = document.querySelector('.course-grid')
  if (!grid) return

  grid.innerHTML = cursos.length
    ? cursos.map((curso, index) => `
      <article class="course-card">
        <div class="course-cover ${['color-blue', 'color-yellow', 'color-green', 'color-pink'][index % 4]}"></div>
        <h2>${curso.nome}</h2>
        <p>Curso disponivel na plataforma</p>
        <span>ID ${curso.id}</span>
      </article>
    `).join('')
    : '<article class="card">Nenhum curso disponivel</article>'
}

async function loadAlunoDashboard() {
  const alunoId = localStorage.getItem('id') || '3'
  const [cursos, horas] = await Promise.all([
    apiRequest('/cursos'),
    apiRequest(`/certificados/horas/${alunoId}`)
  ])

  const certificados = horas.certificados || []
  const aprovados = certificados.filter(item => item.status === 'aprovado').length
  const pendentes = certificados.filter(item => item.status === 'pendente').length
  const progresso = certificados.length ? Math.round((aprovados / certificados.length) * 100) : 0

  setMetricCards([
    String(cursos.length).padStart(2, '0'),
    `${progresso}%`,
    String(pendentes).padStart(2, '0')
  ])

  const list = document.querySelector('.course-list')
  if (!list) return

  list.innerHTML = cursos.length
    ? cursos.map(curso => `
      <article class="course-row">
        <div class="course-info">
          <h3>${curso.nome}</h3>
          <p>${horas.totalHoras || 0} horas registradas</p>
          <div class="progress-bar"><span style="width: ${Math.min(progresso, 100)}%"></span></div>
        </div>

        <span class="status ${progresso >= 100 ? 'approved' : 'pending'}">${progresso >= 100 ? 'Concluido' : 'Em andamento'}</span>
      </article>
    `).join('')
    : '<article class="course-row">Nenhum curso disponivel</article>'
}

async function loadAlunoHistorico() {
  const alunoId = localStorage.getItem('id') || '3'
  const [horas, cursos] = await Promise.all([
    apiRequest(`/certificados/horas/${alunoId}`),
    apiRequest('/cursos')
  ])

  const certificados = horas.certificados || []
  const tbody = tableBody()
  if (!tbody) return

  tbody.innerHTML = certificados.length
    ? certificados.map(certificado => `
      <tr>
        <td>${certificado.arquivo || 'Certificado'}</td>
        <td>${findCursoName(cursos, certificado.cursoId)}</td>
        <td>${formatDate(certificado.dataEnvio)}</td>
        <td>
          <span class="status ${statusClass(certificado.status)}">${statusLabel(certificado.status)}</span>
          ${certificado.motivo ? `<span class="status-note">Motivo: ${certificado.motivo}</span>` : ''}
        </td>
        <td>${certificado.horas || 0}h</td>
      </tr>
    `).join('')
    : emptyRow(5, 'Nenhuma atividade encontrada')
}

async function setupAlunoAtividade() {
  const form = document.querySelector('.activity-form')
  if (!form) return

  form.addEventListener('submit', async event => {
    event.preventDefault()

    const arquivo = document.getElementById('arquivo').files[0]
    if (!arquivo) {
      alert('Selecione um arquivo')
      return
    }

    const formData = new FormData()
    formData.append('certificado', arquivo)
    formData.append('alunoId', localStorage.getItem('id') || '1')
    formData.append('cursoId', prompt('ID do curso:') || '1')
    formData.append('horas', prompt('Quantidade de horas:') || '1')

    const data = await apiRequest('/certificados', {
      method: 'POST',
      body: formData
    })

    alert(data.mensagem)
    form.reset()
  })
}

async function initPage() {
  const page = window.location.pathname.split('/').pop()

  try {
    setupLogoutButton()

    if (page === 'dashboard_admin.html') await loadAdminDashboard()
    if (page === 'cursos_admin.html') await loadAdminCursos()
    if (page === 'coordenador_admin.html') await loadAdminCoordenadores()
    if (page === 'dashboard_coordenador.html') await loadCoordinatorDashboard()
    if (page === 'alunos_coordenador.html') await loadCoordinatorAlunos()
    if (page === 'submissoes_coordenador.html') await loadCoordinatorSubmissoes()
    if (page === 'gestao_coordenador.html') await loadCoordinatorGestao()
    if (page === 'dashboard_aluno.html') await loadAlunoDashboard()
    if (page === 'cursos_aluno.html') await loadAlunoCursos()
    if (page === 'historico_aluno.html') await loadAlunoHistorico()
    if (page === 'atividade_aluno.html') await setupAlunoAtividade()
  } catch (error) {
    console.error(error)
    alert(error.message)
  }
}

document.addEventListener('DOMContentLoaded', initPage)
