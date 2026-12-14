import { useEffect, useMemo, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Activity, ArrowDownToLine, ArrowDownUp, ArrowRight, Bell, BookOpen, BriefcaseBusiness, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, ClipboardList, Command, FileSpreadsheet, GraduationCap, LayoutDashboard, Pencil, Plus, Search, Settings, SlidersHorizontal, Sparkles, Trash2, Users, X } from 'lucide-react'

type Student = { id: string; name: string; year: string; cgpa: string; backlogs?: string; attendance?: string; status: 'Placed' | 'In progress' | 'At risk'; initials: string; color: string; sourceFields?: Record<string, string>; gender?: string; batchId?: string }
type AcademicRecord = { id: string; studentId: string; semester: number; sgpa: string }
type ApiStudent = { studentCode: string; name: string; batch: string; cgpa: number | null; officialCgpa: number | null; backlogs: number | null; attendance: number | null; status: Student['status']; gender: string | null; batchId: string | null; placementStatus: string | null; placementCompany: string | null; jobRole: string | null; packageLpa: number | null }
type ApiAcademicRecord = { id: string; studentId: string; semester: number; sgpa: number }
const API_BASE_URL = 'http://localhost:5193'
const apiRequest = async <T,>(path: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { ...(init?.headers || {}), ...(init?.body ? { 'Content-Type': 'application/json' } : {}) },
  })
  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || `API request failed (${response.status})`)
  }
  if (response.status === 204) return undefined as T
  return response.json() as Promise<T>
}
const mapApiStudent = (row: ApiStudent, index: number): Student => {
  const colors = ['lilac', 'peach', 'mint', 'blue', 'rose', 'gold']
  const sourceFields: Record<string, string> = {
    Placement_Status: row.placementStatus || '',
    Placement_Company: row.placementCompany || '',
    Job_Role_Domain: row.jobRole || '',
    Package_LPA: row.packageLpa == null ? '' : String(row.packageLpa),
    CGPA: row.officialCgpa == null ? '' : String(row.officialCgpa),
    Backlogs: row.backlogs == null ? '' : String(row.backlogs),
    Attendance_Pct: row.attendance == null ? '' : String(row.attendance),
  }
  return {
    id: row.studentCode,
    name: row.name,
    year: row.batch,
    cgpa: row.cgpa == null ? '—' : String(row.cgpa),
    backlogs: row.backlogs == null ? '' : String(row.backlogs),
    attendance: row.attendance == null ? '' : String(row.attendance),
    status: row.status || 'In progress',
    initials: row.name.split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase(),
    color: colors[index % colors.length],
    sourceFields,
    gender: row.gender || undefined,
    batchId: row.batchId || undefined,
  }
}
const mapApiAcademicRecord = (row: ApiAcademicRecord): AcademicRecord => ({ id: row.id, studentId: row.studentId, semester: row.semester, sgpa: String(row.sgpa) })
const AT_RISK_CGPA_THRESHOLD = 6
const AT_RISK_ATTENDANCE_THRESHOLD = 75
const isAtRiskStudent = (student: Student) => {
  const cgpa = Number(student.cgpa)
  const backlogs = Number(student.backlogs ?? student.sourceFields?.Backlogs)
  const attendanceValue = student.attendance ?? student.sourceFields?.Attendance_Pct ?? ''
  const hasAttendance = attendanceValue.trim() !== ''
  const attendance = Number(attendanceValue)
  return student.status === 'At risk' || (cgpa > 0 && cgpa < AT_RISK_CGPA_THRESHOLD) || backlogs > 0 || (hasAttendance && attendance < AT_RISK_ATTENDANCE_THRESHOLD)
}
const nav = [
  { title: 'Workspace', items: [{ label: 'Overview', icon: LayoutDashboard }, { label: 'Students', icon: Users }, { label: 'Academics', icon: BookOpen }, { label: 'Placements', icon: BriefcaseBusiness }] },
  { title: 'Insights', items: [{ label: 'Reports', icon: ClipboardList }] },
]
function App() {
  const [students, setStudents] = useState<Student[]>([])
  const [academicRecords, setAcademicRecords] = useState<AcademicRecord[]>([])
  const [databaseLoaded, setDatabaseLoaded] = useState(false)
  const [databaseError, setDatabaseError] = useState('')
  const [active, setActive] = useState('Students')
  const [search, setSearch] = useState('')
  const [studentPage, setStudentPage] = useState(1)
  const pageSize = 7
  const [statusFilter, setStatusFilter] = useState('All students')
  const [filterOpen, setFilterOpen] = useState(false)
  const [modal, setModal] = useState(false)
  const [toast, setToast] = useState('')
  const [name, setName] = useState('')
  const [sourceFields, setSourceFields] = useState<Record<string, string>>({})
  const [semester, setSemester] = useState('Semester 1')
  const [year, setYear] = useState('2023–27')
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null)
  const [placementStudent, setPlacementStudent] = useState<Student | null>(null)
  const [placementStatus, setPlacementStatus] = useState('In progress')
  const [placementCompany, setPlacementCompany] = useState('')
  const [placementRole, setPlacementRole] = useState('')
  const [placementPackage, setPlacementPackage] = useState('')
  const [academicModal, setAcademicModal] = useState(false)
  const [editingAcademicId, setEditingAcademicId] = useState<string | null>(null)
  const [academicStudentId, setAcademicStudentId] = useState('')
  const [academicSemester, setAcademicSemester] = useState('1')
  const [academicSgpa, setAcademicSgpa] = useState('')
  const filtered = useMemo(() => students.filter(s => `${s.name} ${s.id}`.toLowerCase().includes(search.toLowerCase()) && (statusFilter === 'All students' || s.status === statusFilter)), [students, search, statusFilter])
  const totalStudentPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const visibleStudents = filtered.slice((studentPage - 1) * pageSize, studentPage * pageSize)
  const placed = students.filter(s => s.status === 'Placed').length
  const atRisk = students.filter(isAtRiskStudent).length
  const averageCgpa = students.reduce((total, student) => total + (Number(student.cgpa) || 0), 0) / Math.max(students.filter(student => Number(student.cgpa) > 0).length, 1)
  const topPerformer = [...students].filter(student => Number(student.cgpa) > 0).sort((a, b) => Number(b.cgpa) - Number(a.cgpa))[0]
  const semesterAverages = [1, 2, 3, 4, 5, 6].map(semester => {
    const grades = academicRecords.filter(record => record.semester === semester && Number(record.sgpa) > 0).map(record => Number(record.sgpa))
    return grades.length ? grades.reduce((total, grade) => total + grade, 0) / grades.length : 0
  })
  const selectedSemesterNumber = Number(semester.match(/\d+/)?.[0] || 1)
  const selectedSemesterAverage = semesterAverages[selectedSemesterNumber - 1] || 0
  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2600) }
  const refreshDatabase = async () => {
    try {
      const [studentRows, academicRows] = await Promise.all([
        apiRequest<ApiStudent[]>('/api/students'),
        apiRequest<ApiAcademicRecord[]>('/api/academic-records'),
      ])
      setStudents(studentRows.map(mapApiStudent))
      setAcademicRecords(academicRows.map(mapApiAcademicRecord))
      setDatabaseLoaded(true)
      setDatabaseError('')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not load database records.'
      setDatabaseError(message)
      notify(`Database connection failed: ${message}`)
    }
  }
  useEffect(() => { void refreshDatabase() }, [])
  const openAddStudent = () => { setEditingStudentId(null); setName(''); setYear('2023–27'); setSourceFields({}); setModal(true) }
  const openEditStudent = (student: Student) => { setEditingStudentId(student.id); setName(student.name); setYear(student.year); setSourceFields(student.sourceFields || {}); setModal(true) }
  const openEditPlacement = (student: Student) => { setPlacementStudent(student); setPlacementStatus(student.sourceFields?.Placement_Status || 'In progress'); setPlacementCompany(student.sourceFields?.Placement_Company || ''); setPlacementRole(student.sourceFields?.Job_Role_Domain || ''); setPlacementPackage(student.sourceFields?.Package_LPA || '') }
  const savePlacement = async (event: FormEvent) => {
    event.preventDefault()
    const targetStudent = placementStudent
    if (!targetStudent) return
    try {
      await apiRequest(`/api/placements/by-student/${encodeURIComponent(targetStudent.id)}`, { method: 'PUT', body: JSON.stringify({ status: placementStatus, companyName: placementCompany.trim() || null, jobRole: placementRole.trim() || null, salaryPackageLpa: placementPackage.trim() ? Number(placementPackage) : null, placementDate: null }) })
      await refreshDatabase()
      setPlacementStudent(null)
      notify('Placement record updated in PostgreSQL')
    } catch (error) {
      notify(error instanceof Error ? `Could not save placement: ${error.message}` : 'Could not save placement.')
    }
  }
  const saveStudent = async (event: FormEvent) => {
    event.preventDefault()
    const fullName = name.trim()
    if (!fullName) return
    const optionalNumber = (value: string | undefined) => value?.trim() ? Number(value) : null
    const existing = students.find(student => student.id === editingStudentId)
    const requestBase = {
      fullName,
      batchLabel: year.trim(),
      gender: existing?.gender ?? null,
      batchId: existing?.batchId ?? null,
      officialCgpa: optionalNumber(sourceFields.CGPA),
      backlogs: optionalNumber(sourceFields.Backlogs),
      attendancePct: optionalNumber(sourceFields.Attendance_Pct),
    }
    try {
      if (editingStudentId) {
        await apiRequest(`/api/students/${encodeURIComponent(editingStudentId)}`, { method: 'PUT', body: JSON.stringify(requestBase) })
      } else {
        const studentCode = `CIS-${Date.now()}`
        await apiRequest('/api/students', { method: 'POST', body: JSON.stringify({ studentCode, ...requestBase }) })
      }
      await refreshDatabase()
      setModal(false)
      setName('')
      notify(editingStudentId ? 'Student record updated in PostgreSQL' : 'Student record added to PostgreSQL')
    } catch (error) {
      notify(error instanceof Error ? `Could not save student: ${error.message}` : 'Could not save student.')
    }
  }
  const deleteStudent = async (student: Student) => {
    if (!window.confirm(`Archive ${student.name}? Linked academic history will be kept.`)) return
    try {
      await apiRequest(`/api/students/${encodeURIComponent(student.id)}`, { method: 'DELETE' })
      await refreshDatabase()
      notify('Student record archived in PostgreSQL')
    } catch (error) {
      notify(error instanceof Error ? `Could not archive student: ${error.message}` : 'Could not archive student.')
    }
  }
  const openAcademicForm = (record?: AcademicRecord) => {
    setEditingAcademicId(record?.id || null); setAcademicStudentId(record?.studentId || students[0]?.id || ''); setAcademicSemester(String(record?.semester || 1)); setAcademicSgpa(record?.sgpa || ''); setAcademicModal(true)
  }
  const saveAcademicRecord = async (event: FormEvent) => {
    event.preventDefault()
    const semesterNumber = Number(academicSemester)
    const duplicate = academicRecords.some(r => r.studentId === academicStudentId && r.semester === semesterNumber && r.id !== editingAcademicId)
    if (duplicate) { notify('That student already has a record for this semester'); return }
    try {
      if (editingAcademicId) {
        await apiRequest(`/api/academic-records/${encodeURIComponent(editingAcademicId)}`, { method: 'PUT', body: JSON.stringify({ sgpa: Number(academicSgpa) }) })
      } else {
        await apiRequest('/api/academic-records', { method: 'POST', body: JSON.stringify({ studentCode: academicStudentId, semester: semesterNumber, sgpa: Number(academicSgpa) }) })
      }
      await refreshDatabase()
      setAcademicModal(false)
      notify(editingAcademicId ? 'Academic record updated in PostgreSQL' : 'Academic record added to PostgreSQL')
    } catch (error) {
      notify(error instanceof Error ? `Could not save academic record: ${error.message}` : 'Could not save academic record.')
    }
  }
  const deleteAcademicRecord = async (record: AcademicRecord) => {
    if (!window.confirm(`Delete the Semester ${record.semester} record?`)) return
    try {
      await apiRequest(`/api/academic-records/${encodeURIComponent(record.id)}`, { method: 'DELETE' })
      await refreshDatabase()
      notify('Academic record deleted from PostgreSQL')
    } catch (error) {
      notify(error instanceof Error ? `Could not delete academic record: ${error.message}` : 'Could not delete academic record.')
    }
  }
  const exportCsv = () => {
    const sourceHeaders = Array.from(new Set(filtered.flatMap(student => Object.keys(student.sourceFields || {}))))
    const headers = Array.from(new Set(['Student_ID', 'Student_Name', 'Batch', 'CGPA', 'Backlogs', 'Attendance_Pct', ...sourceHeaders]))
    const rows = [headers, ...filtered.map(student => {
      const core: Record<string, string> = { Student_ID: student.id, Student_Name: student.name, Batch: student.year, CGPA: student.cgpa, Backlogs: student.backlogs || '', Attendance_Pct: student.attendance || '' }
      return headers.map(header => core[header] ?? student.sourceFields?.[header] ?? '')
    })]
    const csv = rows.map(row => row.map(v => `"${v.replace(/"/g, '""')}"`).join(',')).join('\n')
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); link.download = 'campusinsight-students.csv'; link.click(); URL.revokeObjectURL(link.href); notify('Student list exported')
  }
  const pageTitle: Record<string, string> = { Overview: 'Your campus, at a glance', Students: 'Student records', Academics: 'Academic records', Placements: 'Placement records', Reports: 'Reports & exports' }
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><span /><span /><span /><span /></div><span>campus<span className="brand-light">insight</span></span></div>
      <button className="workspace-switch"><div className="campus-avatar">S</div><div className="workspace-copy"><b>SCMS School of Engineering</b><small>Campus workspace</small></div><ChevronDown size={15} /></button>
      <div className="nav-list">{nav.map(group => <div className="nav-group" key={group.title}><div className="nav-label">{group.title}</div>{group.items.map(item => <button key={item.label} onClick={() => setActive(item.label)} className={`nav-item ${active === item.label ? 'active' : ''}`}><item.icon size={17} strokeWidth={1.8} /><span>{item.label}</span>{item.label === 'Students' && <span className="nav-count">{students.length}</span>}</button>)}</div>)}
        <div className="nav-group"><div className="nav-label">Manage</div><button className="nav-item" onClick={() => notify('Settings will be available with the connected service.')}><Settings size={17} strokeWidth={1.8} /><span>Settings</span></button></div>
      </div>
      <div className="sidebar-bottom"><div className="help-card"><div className="help-icon"><CircleHelp size={17} /></div><div><b>Need a hand?</b><small>Visit the help center</small></div><ArrowRight size={14} /></div><div className="user-card"><div className="user-avatar">FR</div><div className="user-meta"><b>Fatma Ridha</b><small>Administrator</small></div><button className="icon-button"><MoreDots /></button></div></div>
    </aside>
    <main className="main-area"><header className="topbar"><div className="crumb"><span>Workspace</span><ChevronRight size={14} /><b>{active}</b></div><div className="top-actions"><span className="term-pill"><span className="live-dot" /> 2026–27 academic year <ChevronDown size={13} /></span><button className="icon-button notification" aria-label="Notifications" onClick={() => notify('You’re all caught up')}><Bell size={17} /><i /></button><div className="mini-avatar">FR</div></div></header>
      <div className="page-content"><div className="page-heading"><div><div className="eyebrow"><span className="eyebrow-icon"><Sparkles size={12} /></span> STUDENT DATA MANAGEMENT <span className="divider">/</span> PHASE I <span className="demo-eyebrow">{databaseLoaded ? 'POSTGRESQL CONNECTED' : 'DATABASE CONNECTING'}</span></div><h1>{pageTitle[active] || active}</h1><p>Manage student and academic records.</p></div>{(active === 'Students' || active === 'Overview') && <div className="toolbar-actions"><button className="primary-button" onClick={openAddStudent}><Plus size={17} /> Add student</button></div>}</div>
      <div className="insight-banner"><div className="banner-symbol"><FileSpreadsheet size={19} /></div><div className="banner-text"><strong>{databaseError ? 'Database connection problem' : databaseLoaded ? 'PostgreSQL connected' : 'Connecting to PostgreSQL'}</strong><span>{databaseError || (databaseLoaded ? 'Student and semester records are loaded from the CampusInsight database.' : 'Loading student and semester records from the database.')}</span></div><button className="banner-link" onClick={() => setActive('Academics')}>Open academic records <ArrowRight size={14} /></button><button className="banner-close" onClick={e => e.currentTarget.parentElement?.remove()} aria-label="Dismiss"><X size={16}/></button></div>
      <section className="stats-grid"><StatCard label="Total students" value={String(students.length).padStart(2,'0')} sub="Loaded student records" icon={<Users size={17}/>} trend="Current" tone="violet" chart={[12,17,14,22,18,28,24,34,30,41,35,48]}/><StatCard label="Placed" value={String(placed).padStart(2,'0')} sub="From linked placement records" icon={<BriefcaseBusiness size={17}/>} trend="Current" tone="green" chart={[9,14,12,18,16,23,20,28,27,34,31,42]}/><StatCard label="Avg. CGPA" value={averageCgpa.toFixed(2)} sub="Across current records" icon={<GraduationCap size={17}/>} trend="Current" tone="blue" chart={[23,19,28,26,33,30,37,34,42,38,46,49]}/><StatCard label="At-risk students" value={String(atRisk).padStart(2,'0')} sub={`Any backlog · CGPA < ${AT_RISK_CGPA_THRESHOLD} · attendance < ${AT_RISK_ATTENDANCE_THRESHOLD}%`} icon={<Activity size={17}/>} trend="Current" tone="amber" chart={[42,34,39,29,35,27,30,21,28,18,24,17]}/></section>
      {active === 'Students' || active === 'Overview' ? <section className="content-grid"><div className="panel students-panel"><div className="panel-head"><div><div className="panel-title-row"><h2>Student directory</h2><span className="soft-count">{students.length}</span></div><p>Academic and placement records, all together.</p></div><button className="text-button" onClick={() => setActive('Students')}>View all <ArrowRight size={14}/></button></div>
        <div className="table-toolbar"><div className="search-box"><Search size={15}/><input placeholder="Search by name or student ID..." value={search} onChange={e=>{setSearch(e.target.value);setStudentPage(1)}}/><kbd><Command size={10}/> K</kbd></div><div className="toolbar-actions"><div className="filter-wrap"><button className={`secondary-button ${filterOpen?'selected':''}`} onClick={()=>setFilterOpen(!filterOpen)}><SlidersHorizontal size={14}/> Filter <ChevronDown size={13}/></button>{filterOpen&&<div className="filter-menu">{['All students','Placed','In progress','At risk'].map(option=><button key={option} onClick={()=>{setStatusFilter(option);setStudentPage(1);setFilterOpen(false)}} className={statusFilter===option?'chosen':''}>{option}{statusFilter===option&&<span>✓</span>}</button>)}</div>}</div><button className="secondary-button" onClick={exportCsv}><ArrowDownToLine size={14}/> Export</button></div></div>
        <div className="table-scroll"><table><thead><tr><th><input type="checkbox" aria-label="Select all students" /></th><th>STUDENT <ArrowDownUp size={11}/></th><th>BATCH</th><th>CGPA <ArrowDownUp size={11}/></th><th>PLACEMENT STATUS</th><th>ACTIONS</th></tr></thead><tbody>{visibleStudents.map(s=><tr key={s.id}><td><input type="checkbox" aria-label={`Select ${s.name}`}/></td><td><div className="student-cell"><div className={`student-avatar ${s.color}`}>{s.initials}</div><div className="student-info"><b>{s.name}</b><small>{s.id}</small></div></div></td><td><span className="batch-tag">{s.year}</span></td><td><span className="cgpa-value">{s.cgpa}</span></td><td>{s.status}</td><td><div className="row-actions"><button className="row-more" onClick={()=>openEditStudent(s)} aria-label={`Edit ${s.name}`} title="Edit"><Pencil size={13}/></button><button className="row-more delete-action" onClick={()=>deleteStudent(s)} aria-label={`Delete ${s.name}`} title="Delete"><Trash2 size={13}/></button></div></td></tr>)}</tbody></table>{filtered.length===0&&<div className="empty-state">{students.length === 0 ? 'No student records are available. Add a student to begin.' : 'No student records match this search.'}</div>}</div>
        <div className="table-footer"><span>Showing <b>{filtered.length===0?0:(studentPage-1)*pageSize+1}–{Math.min(studentPage*pageSize,filtered.length)}</b> of <b>{filtered.length}</b> students</span><div className="pagination"><button aria-label="Previous page" disabled={studentPage<=1} onClick={()=>setStudentPage(Math.max(1,studentPage-1))}><ChevronLeft size={15}/></button><button className="page-current">{studentPage} / {totalStudentPages}</button><button aria-label="Next page" disabled={studentPage>=totalStudentPages} onClick={()=>setStudentPage(Math.min(totalStudentPages,studentPage+1))}><ChevronRight size={15}/></button></div></div>
      </div>
      <div className="right-column"><div className="panel academic-panel"><div className="panel-head compact"><div><div className="panel-title-row"><h2>Academic snapshot</h2><button className="more-inline" aria-label="More academic options"><MoreDots/></button></div><p>Semester performance overview</p></div></div><label className="semester-select"><BookOpen size={14}/><select aria-label="Select semester for academic snapshot" value={semester} onChange={e=>setSemester(e.target.value)}>{[1,2,3,4,5,6,7,8].map(n=><option key={n} value={`Semester ${n}`}>Semester {n}</option>)}</select><ChevronDown size={13}/></label><div className="grade-chart"><div className="chart-y"><span>10</span><span>8</span><span>6</span><span>4</span></div><div className="chart-main"><div className="chart-gridlines"><span/><span/><span/><span/></div><div className="bars">{semesterAverages.map((n,i)=><div className="bar-column" key={i}><div className={`bar ${i===selectedSemesterNumber-1?'bar-highlight':''}`} style={{height:`${Math.max(n,0)*10}%`}}/><span>{`S${i+1}`}</span></div>)}</div></div></div><div className="chart-legend"><span className="legend-dot"/> Semester {selectedSemesterNumber} average SGPA <strong>{selectedSemesterAverage ? selectedSemesterAverage.toFixed(2) : '—'}</strong></div><div className="snapshot-divider"/><div className="mini-stats"><div><small>Top performer</small><b>{topPerformer?.name || 'No grade data'} <span>{topPerformer?.cgpa || '—'}</span></b></div><div><small>At-risk students</small><b>{atRisk} students <span className="attention">Current records</span></b></div></div></div>
      </div></section> : active === 'Academics' ? <AcademicWorkspace students={students} records={academicRecords} databaseLoaded={databaseLoaded} onAdd={() => openAcademicForm()} onEdit={openAcademicForm} onDelete={deleteAcademicRecord} /> : active === 'Reports' ? <ReportsWorkspace students={students} onExport={exportCsv} /> : <RecordsWorkspace active={active} students={students} databaseLoaded={databaseLoaded} onAdd={openAddStudent} onExport={exportCsv} onEditPlacement={openEditPlacement} />}
      <footer className="page-footer"><span>CampusInsight <span>·</span> Student intelligence platform</span><span><span className="secure-dot"/> {databaseLoaded ? 'PostgreSQL database' : 'Database unavailable'} <span className="footer-divider">·</span> {databaseLoaded ? 'Synced' : 'Not connected'}</span></footer>
      </div>
    </main>
    {modal&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setModal(false)}}><form className="modal" onSubmit={saveStudent}><div className="modal-head"><div><span className="eyebrow">STUDENT RECORD</span><h2>{editingStudentId ? 'Edit student' : 'Add a student'}</h2></div><button type="button" className="icon-button" onClick={()=>setModal(false)} aria-label="Close"><X size={18}/></button></div>{editingStudentId && <label>Student ID<input value={editingStudentId} readOnly /></label>}<label>Full name<input required placeholder="Enter student name" value={name} onChange={e=>setName(e.target.value)}/></label><label>Batch<input required value={year} onChange={e=>setYear(e.target.value)} placeholder="e.g. 2023-27" /></label><p className="form-note">Academic and placement records are managed in their own database sections.</p><div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setModal(false)}>Cancel</button><button className="primary-button"><Plus size={16}/>{editingStudentId ? 'Save changes' : 'Add student'}</button></div></form></div>}
    {academicModal&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setAcademicModal(false)}}><form className="modal" onSubmit={saveAcademicRecord}><div className="modal-head"><div><span className="eyebrow">ACADEMIC RECORD</span><h2>{editingAcademicId?'Edit academic record':'Add academic record'}</h2></div><button type="button" className="icon-button" onClick={()=>setAcademicModal(false)} aria-label="Close"><X size={18}/></button></div><label>Student<select required value={academicStudentId} disabled={Boolean(editingAcademicId)} onChange={e=>setAcademicStudentId(e.target.value)}>{students.map(s=><option key={s.id} value={s.id}>{s.id} · {s.name}</option>)}</select></label><div className="form-row"><label>Semester<select value={academicSemester} disabled={Boolean(editingAcademicId)} onChange={e=>setAcademicSemester(e.target.value)}>{[1,2,3,4,5,6,7,8].map(n=><option key={n} value={n}>Semester {n}</option>)}</select></label><label>SGPA<input required type="number" min="0" max="10" step="0.01" value={academicSgpa} onChange={e=>setAcademicSgpa(e.target.value)} placeholder="0.00–10.00" /></label></div><small className="form-note">CGPA is calculated from semester records. Backlogs and attendance were not included in this database import.</small><div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setAcademicModal(false)}>Cancel</button><button className="primary-button"><Plus size={16}/>{editingAcademicId?'Save changes':'Add record'}</button></div></form></div>}
    {placementStudent&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setPlacementStudent(null)}}><form className="modal" onSubmit={savePlacement}><div className="modal-head"><div><span className="eyebrow">PLACEMENT RECORD</span><h2>Edit placement</h2></div><button type="button" className="icon-button" onClick={()=>setPlacementStudent(null)} aria-label="Close"><X size={18}/></button></div><label>Student<input readOnly value={`${placementStudent.id} · ${placementStudent.name}`} /></label><label>Placement status<select value={placementStatus} onChange={e=>setPlacementStatus(e.target.value)}>{['In progress','Placed','Not placed','Offer received'].map(value=><option key={value}>{value}</option>)}</select></label><label>Company<input value={placementCompany} onChange={e=>setPlacementCompany(e.target.value)} placeholder="Company name" /></label><label>Job role<input value={placementRole} onChange={e=>setPlacementRole(e.target.value)} placeholder="Role or domain" /></label><label>Package (LPA)<input type="number" min="0" step="0.01" value={placementPackage} onChange={e=>setPlacementPackage(e.target.value)} placeholder="e.g. 6.50" /></label><div className="modal-actions"><button type="button" className="secondary-button" onClick={()=>setPlacementStudent(null)}>Cancel</button><button className="primary-button"><Plus size={16}/>Save placement</button></div></form></div>}
    {toast&&<div className="toast"><span>✓</span>{toast}</div>}
  </div>
}
function StatCard({label,value,sub,icon,trend,tone,chart}:{label:string;value:string;sub:string;icon:ReactNode;trend:string;tone:string;chart:number[]}){return <div className="stat-card"><div className="stat-top"><span className={`stat-icon ${tone}`}>{icon}</span><span className={`trend ${tone}`}>{trend}</span></div><div className="stat-value">{value}</div><div className="stat-label">{label}</div><div className="stat-bottom"><span>{sub}</span><svg className={`sparkline ${tone}`} viewBox="0 0 100 32" preserveAspectRatio="none"><polyline points={chart.map((v,i)=>`${i*9},${31-v*.55}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke"/></svg></div></div>}
function AcademicWorkspace({students,records,databaseLoaded,onAdd,onEdit,onDelete}:{students:Student[];records:AcademicRecord[];databaseLoaded:boolean;onAdd:()=>void;onEdit:(record:AcademicRecord)=>void;onDelete:(record:AcademicRecord)=>void}){
  const [query,setQuery]=useState('')
  const studentMap=new Map(students.map(s=>[s.id,s]))
  const filteredStudents=students.filter(s=>`${s.id} ${s.name}`.toLowerCase().includes(query.toLowerCase())||records.some(r=>r.studentId===s.id&&`semester ${r.semester}`.toLowerCase().includes(query.toLowerCase())))
  const recordsByStudent=new Map<string,Map<number,AcademicRecord>>()
  records.forEach(record=>{const semesters=recordsByStudent.get(record.studentId)||new Map<number,AcademicRecord>();semesters.set(record.semester,record);recordsByStudent.set(record.studentId,semesters)})
  const visibleRecords=records.filter(r=>filteredStudents.some(s=>s.id===r.studentId))
  const exportRecords=()=>{const rows=[['Student ID','Student name','Semester','SGPA','Official CGPA','Backlogs','Attendance %'],...visibleRecords.map(r=>[r.studentId,studentMap.get(r.studentId)?.name||'',String(r.semester),r.sgpa,studentMap.get(r.studentId)?.cgpa||'',studentMap.get(r.studentId)?.backlogs||'',studentMap.get(r.studentId)?.attendance||''])];const csv=rows.map(row=>row.map(v=>`"${v.replace(/"/g,'""')}"`).join(',')).join('\n');const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));link.download='campusinsight-academic-records.csv';link.click();URL.revokeObjectURL(link.href)}
  return <section className="records-panel panel"><div className="records-heading"><div><div className="panel-title-row"><h2>Academic records</h2><span className="soft-count">{records.length} records</span><span className="sample-pill">{databaseLoaded?'POSTGRESQL DATA':'DATABASE EMPTY'}</span></div><p>One row per student, with cumulative CGPA followed by each semester SGPA.</p></div><div className="record-actions"><button className="secondary-button" onClick={exportRecords}><ArrowDownToLine size={14}/> Export CSV</button><button className="primary-button" onClick={onAdd} disabled={students.length===0}><Plus size={15}/> Add academic record</button></div></div><div className="record-filters"><div className="search-box"><Search size={15}/><input placeholder="Search student or semester..." value={query} onChange={e=>setQuery(e.target.value)}/></div><span className="record-batch"><BookOpen size={13}/> CGPA · Semester SGPA</span></div><div className="table-scroll"><table className="records-table academic-records-table"><thead><tr><th>STUDENT</th><th>CUMULATIVE CGPA</th>{[1,2,3,4,5,6,7,8].map(n=><th key={n}>SEM {n} SGPA</th>)}</tr></thead><tbody>{filteredStudents.map(s=>{const semesters=recordsByStudent.get(s.id);return <tr key={s.id}><td><div className="student-cell"><div className={`student-avatar ${s.color}`}>{s.initials}</div><div className="student-info"><b>{s.name}</b><small>{s.id}</small></div></div></td><td><b className="record-value">{s.cgpa||'—'}</b></td>{[1,2,3,4,5,6,7,8].map(n=>{const record=semesters?.get(n);return <td key={n} className="semester-grade-cell">{record?<><b className="record-value">{record.sgpa||'—'}</b><span className="semester-grade-actions"><button className="row-more" onClick={()=>onEdit(record)} aria-label={`Edit semester ${n} SGPA for ${s.name}`} title="Edit"><Pencil size={12}/></button><button className="row-more delete-action" onClick={()=>onDelete(record)} aria-label={`Delete semester ${n} SGPA for ${s.name}`} title="Delete"><Trash2 size={12}/></button></span></>:<span className="missing-grade">—</span>}</td>})}</tr>})}</tbody></table>{filteredStudents.length===0&&<div className="empty-state">No students or semesters match this search.</div>}</div><div className="table-footer"><span>Showing <b>{filteredStudents.length}</b> students · <b>{visibleRecords.length}</b> semester records</span><span className="demo-note">Use the icons beside an SGPA to edit or delete that semester.</span></div></section>
}
function RecordsWorkspace({active,students,databaseLoaded,onAdd,onExport,onEditPlacement}:{active:string;students:Student[];databaseLoaded:boolean;onAdd:()=>void;onExport:()=>void;onEditPlacement:(student:Student)=>void}){
  const academics = active === 'Academics'
  const columns = academics ? ['STUDENT','SEMESTER SGPA','OVERALL CGPA','RECORD STATUS'] : ['STUDENT','COMPANY','ROLE','PACKAGE','PLACEMENT STATUS','ACTIONS']
  return <section className="records-panel panel"><div className="records-heading"><div><div className="panel-title-row"><h2>{academics?'Academic records':'Placement records'}</h2><span className="soft-count">{students.length} records</span><span className="sample-pill">{databaseLoaded?'POSTGRESQL DATA':'DATABASE EMPTY'}</span></div><p>{academics?'Semester performance records from PostgreSQL.':'Company, role and salary details for student placement outcomes.'}</p></div><div className="record-actions"><button className="secondary-button" onClick={onExport}><ArrowDownToLine size={14}/> Export</button><button className="primary-button" onClick={onAdd}><Plus size={15}/>{academics?'Add academic record':'Add student record'}</button></div></div>
    <div className="record-filters"><div className="search-box"><Search size={15}/><input placeholder="Search student records..." onChange={e=>{const term=e.target.value.toLowerCase(); document.querySelectorAll<HTMLTableRowElement>('.records-table tbody tr').forEach(row=>row.hidden=!row.innerText.toLowerCase().includes(term))}}/></div><span className="record-batch"><span className="live-dot"/> Batch 2023–27 <ChevronDown size={13}/></span></div>
    <div className="table-scroll"><table className="records-table"><thead><tr>{columns.map((col,i)=><th key={col}>{col}{i===0&&<ArrowDownUp size={11}/>}</th>)}</tr></thead><tbody>{students.map((s,i)=><tr key={s.id}><td><div className="student-cell"><div className={`student-avatar ${s.color}`}>{s.initials}</div><div className="student-info"><b>{s.name}</b><small>{s.id}</small></div></div></td>{academics?<><td><b className="record-value">{s.cgpa==='—'?'—':(Number(s.cgpa)-0.2).toFixed(2)}</b></td><td><b className="record-value">{s.cgpa}</b></td><td><span className="record-state"><i/>Up to date</span></td></>:<><td><span className="company-name">{s.sourceFields?.Placement_Company || '—'}</span></td><td>{s.sourceFields?.Job_Role_Domain || '—'}</td><td><b className="record-value">{s.sourceFields?.Package_LPA || '—'}</b></td><td>{s.sourceFields?.Placement_Status || '—'}</td><td><button className="row-more" onClick={()=>onEditPlacement(s)} aria-label={`Edit placement fields for ${s.name}`} title="Edit placement"><Pencil size={13}/></button></td></>}</tr>)}</tbody></table></div><div className="table-footer"><span>Showing <b>{students.length}</b> of <b>{students.length}</b> records <span className="demo-note">· Placement values are read from PostgreSQL</span></span><button className="text-button" onClick={()=>onAdd()}>Manage students <ArrowRight size={14}/></button></div>
  </section>
}
function ReportsWorkspace({students,onExport}:{students:Student[];onExport:()=>void}){return <section className="panel reports-panel"><div className="reports-intro"><div className="reports-icon"><ClipboardList size={20}/></div><div><h2>Report center</h2><p>Export records from the current project dataset.</p></div></div><div className="report-row"><div className="report-file"><div className="file-icon">CSV</div><div><b>Student directory</b><small>{students.length} student records · CSV spreadsheet</small></div></div><span className="report-ready"><i/>Ready to export</span><button className="secondary-button" onClick={onExport}><ArrowDownToLine size={14}/> Download CSV</button></div><div className="report-row planned"><div className="report-file"><div className="file-icon lavender">PDF</div><div><b>Academic performance summary</b><small>Semester SGPA and CGPA</small></div></div><span className="report-planned">Sample view</span><button className="secondary-button" disabled>API pending</button></div><div className="report-row planned"><div className="report-file"><div className="file-icon green">CSV</div><div><b>Placement outcomes</b><small>Company, role and package details</small></div></div><span className="report-planned">Sample view</span><button className="secondary-button" disabled>API pending</button></div><div className="report-note"><Sparkles size={15}/><span>AI insight reports and placement probability exports are part of Phase II.</span></div></section>}
function MoreDots(){return <span className="dots"><i/><i/><i/></span>}
export default App


