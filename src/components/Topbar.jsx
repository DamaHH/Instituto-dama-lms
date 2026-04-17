import React, { useEffect, useState, useRef } from 'react';
import { Wand2, Inbox, Menu, Compass, BookOpenCheck, Bookmark, FolderOpen, Users, MessagesSquare } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import { supabase } from '../lib/supabase';
import { NavLink } from 'react-router-dom';

const Topbar = ({ toggleSidebar }) => {
  const { profile, role, setSession } = useAuthStore();
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'dark');
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationsRef = useRef(null);

  useEffect(() => {
    if (profile?.id_usuario) {
      fetchNotifications();
    }
  }, [profile]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const fetchNotifications = async () => {
    const { data } = await supabase.from('notificaciones')
      .select('*')
      .eq('id_usuario', profile.id_usuario)
      .order('fecha', { ascending: false })
      .limit(10);
    if (data) setNotifications(data);
  };

  const markAllAsRead = async () => {
    if (notifications.length === 0) return;
    await supabase.from('notificaciones').update({ leido: true }).eq('id_usuario', profile.id_usuario);
    fetchNotifications();
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSession(null);
  };

  return (
    <header className="topbar">
      <div className="topbar-search">
        <button className="icon-btn mobile-menu-btn" onClick={toggleSidebar} aria-label="Menu">
          <Menu size={24} />
        </button>
        <span style={{fontWeight: 900, color: 'var(--primary)', fontSize: '1.2rem', marginLeft: '1rem', letterSpacing: '0.05rem'}}>INSTITUTO DAMA</span>
      </div>

      <nav className="topbar-nav" style={{display: 'flex', gap: '1.2rem', flex: 1, justifyContent: 'center'}}>
        <NavLink title="Inicio" to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <Compass size={18} />
          <span>Inicio</span>
        </NavLink>
        
        {(role === 'Docente' || role === 'Admin') && (
          <NavLink title="Mis Cursos" to="/cursos" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <FolderOpen size={18} />
            <span>Mis Cursos</span>
          </NavLink>
        )}

        {role === 'Estudiante' && (
          <>
            <NavLink title="Catálogo V" to="/catalogo" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Bookmark size={18} />
              <span>Catálogo</span>
            </NavLink>
            <NavLink title="Calificaciones" to="/calificaciones" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <BookOpenCheck size={18} />
              <span>Calificaciones</span>
            </NavLink>
          </>
        )}

        {role === 'Admin' && (
          <NavLink title="Gestión de Usuarios" to="/usuarios" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Users size={18} />
            <span>Usuarios</span>
          </NavLink>
        )}

        <NavLink title="Foros de Debate" to="/foros" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          <MessagesSquare size={18} />
          <span>Foros</span>
        </NavLink>
      </nav>
      
      <div className="topbar-actions">
        {/* Herramientas Secundarias */}
        <div className="sidebar-tools-row">
          <div style={{position: 'relative'}} ref={notificationsRef}>
            <button className="icon-btn" aria-label="Notificaciones" onClick={() => setShowNotifications(!showNotifications)}>
              <Inbox size={20} />
              {notifications.filter(n => !n.leido).length > 0 && (
                <span style={{position:'absolute', top:0, right:0, background:'var(--danger)', color:'white', borderRadius:'50%', fontSize:'10px', padding:'2px 5px'}}>
                  {notifications.filter(n => !n.leido).length}
                </span>
              )}
            </button>
            
            {showNotifications && (
              <div className="glass" style={{position:'absolute', bottom:'120%', left:0, width:'300px', padding:'1rem', zIndex:1000}}>
                <div style={{display:'flex', justifyContent:'space-between', marginBottom:'0.5rem'}}>
                  <h4 style={{margin:0}}>Mensajes</h4>
                  <button style={{background:'none', border:'none', color:'var(--primary)', cursor:'pointer', fontSize:'0.8rem'}} onClick={markAllAsRead}>Limpiar</button>
                </div>
                <hr style={{margin: '0.5rem 0', borderColor: 'var(--border-color)'}}/>
                <div style={{maxHeight:'300px', overflowY:'auto'}}>
                  {notifications.length > 0 ? notifications.map(n => (
                    <div key={n.id_notificacion} style={{padding:'0.5rem', borderBottom:'1px solid var(--border-color)', opacity: n.leido ? 0.6 : 1}}>
                      <p style={{margin:0, fontSize:'0.9rem'}}>{n.mensaje}</p>
                      <small style={{color:'var(--text-secondary)', fontSize:'0.75rem'}}>{new Date(n.fecha).toLocaleDateString()}</small>
                    </div>
                  )) : <p style={{fontSize:'0.85rem'}}>Bandeja vacía.</p>}
                </div>
              </div>
            )}
          </div>

          <button className="icon-btn" onClick={toggleTheme} aria-label="Cambiar Tema" title="Alternar Vista Neon">
            <Wand2 size={20} />
          </button>
          
          <button className="icon-btn" style={{color: 'var(--danger)'}} title="Cerrar Sesión" onClick={handleLogout}>
            Salir
          </button>
        </div>
        <div className="user-profile-sm">
          <img src={`https://api.dicebear.com/7.x/initials/svg?seed=${profile?.nombre || 'U'}&backgroundColor=111111`} alt="Avatar" className="avatar-sm" />
          <div className="user-info">
            <span className="user-name">{profile?.nombre || 'Usuario'}</span>
            <span className="user-role">{role}</span>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Topbar;
