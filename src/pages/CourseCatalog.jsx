import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import useAuthStore from '../store/useAuthStore';
import { Search, Filter, MonitorPlay, Check } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import './CourseCatalog.css';

const CourseCatalog = () => {
  const { profile } = useAuthStore();
  const navigate = useNavigate();
  
  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [inscribedCourses, setInscribedCourses] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCatalogs();
  }, [profile]);

  const fetchCatalogs = async () => {
    const [coursesRes, catsRes, inscribedRes] = await Promise.all([
      supabase.from('cursos').select('*, categorias(nombre), usuarios(nombre)').eq('estado', 'activo'),
      supabase.from('categorias').select('*'),
      supabase.from('inscripciones').select('id_curso').eq('id_usuario', profile?.id_usuario || '')
    ]);

    if (!coursesRes.error) setCourses(coursesRes.data);
    if (!catsRes.error) setCategories(catsRes.data);
    if (!inscribedRes.error) setInscribedCourses(inscribedRes.data.map(i => i.id_curso));
    
    setLoading(false);
  };

  const handleEnroll = async (courseId) => {
    const { error } = await supabase.from('inscripciones').insert([
      { id_usuario: profile.id_usuario, id_curso: courseId }
    ]);
    if (!error) {
      alert("¡Te inscribiste con éxito al curso!");
      navigate(`/curso/${courseId}`);
    } else {
      alert("Hubo un error: " + error.message);
    }
  };

  const handleUnenroll = async (courseId) => {
    if (!window.confirm("¿Estás 100% seguro de darte de baja de este curso? Tu progreso podría perderse.")) return;
    await supabase.from('inscripciones').delete().eq('id_curso', courseId).eq('id_usuario', profile.id_usuario);
    fetchCatalogs();
  };

  const filteredCourses = courses.filter(c => {
    const matchesSearch = c.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          c.descripcion?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory ? c.id_categoria === selectedCategory : true;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="catalog-page">
      <div className="catalog-header glass animate-fade-in">
        <div className="catalog-title">
          <MonitorPlay className="title-icon" size={28} />
          <div>
            <h1>Catálogo de Cursos</h1>
            <p>Explora e inscríbete a los nuevos cursos disponibles en la plataforma.</p>
          </div>
        </div>

        <div className="catalog-filters">
          <div className="search-bar">
            <Search size={18} className="search-icon" />
            <input 
              type="text" 
              placeholder="Buscar curso..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          
          <div className="filter-dropdown select-group">
            <Filter size={18} className="input-icon" style={{left: '0.8rem', zIndex: 1}} />
            <select value={selectedCategory} onChange={(e) => setSelectedCategory(e.target.value)} style={{paddingLeft: '2.5rem', width: 'auto'}}>
              <option value="">Todas las categorías</option>
              {categories.map(cat => (
                <option key={cat.id_categoria} value={cat.id_categoria}>{cat.nombre}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading ? <p>Cargando catálogo...</p> : (
        <div className="formal-table-container animate-fade-in">
          <table className="formal-table">
            <thead>
              <tr>
                <th>Banner</th>
                <th>Nombre del Curso</th>
                <th>Docente</th>
                <th>Categoría</th>
                <th style={{textAlign: 'right'}}>Acción</th>
              </tr>
            </thead>
            <tbody>
              {filteredCourses.length > 0 ? filteredCourses.map((curso, idx) => {
                const isInscribed = inscribedCourses.includes(curso.id_curso);

                return (
                  <tr key={curso.id_curso} style={{animationDelay: `${idx * 0.05}s`}}>
                    <td style={{width: '100px'}}>
                      <div style={{width: '80px', height: '50px', background: 'var(--bg-surface-hover)', borderRadius: 'var(--radius-sm)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
                        {curso.imagen ? <img src={curso.imagen} alt={curso.nombre} style={{width: '100%', height: '100%', objectFit: 'cover'}} /> : <MonitorPlay size={24} color="var(--text-secondary)" opacity={0.5} />}
                      </div>
                    </td>
                    <td>
                      <div style={{fontWeight: 700, color: 'var(--text-primary)'}}>{curso.nombre}</div>
                      <div style={{fontSize: '0.85rem', color: 'var(--text-secondary)'}}>{curso.descripcion?.substring(0, 60)}...</div>
                    </td>
                    <td><span style={{fontWeight: 600, color: 'var(--text-secondary)'}}>{curso.usuarios?.nombre || 'Docente'}</span></td>
                    <td><span className="formal-badge">{curso.categorias?.nombre}</span></td>
                    <td>
                      <div className="actions-cell">
                        {isInscribed ? (
                           <>
                             <button className="btn" style={{background: 'var(--success)', color: 'white', padding: '0.5rem 1rem'}} onClick={() => navigate(`/curso/${curso.id_curso}`)}>
                               <Check size={16} /> Entrar al curso
                             </button>
                             <button className="btn btn-outline" style={{borderColor: 'var(--danger)', color: 'var(--danger)', padding: '0.5rem 1rem'}} onClick={() => handleUnenroll(curso.id_curso)} title="Darse de Baja">
                               Salir
                             </button>
                           </>
                        ) : (
                           <button className="btn btn-primary" style={{padding: '0.5rem 1.5rem'}} onClick={() => handleEnroll(curso.id_curso)}>
                             Inscribirme
                           </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              }) : (
                <tr><td colSpan="5" style={{textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)'}}>No se encontraron cursos con estos filtros.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default CourseCatalog;
