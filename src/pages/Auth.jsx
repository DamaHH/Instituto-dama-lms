import React, { useState } from 'react';
import { supabase } from '../lib/supabase';
import { Mail, Lock, User, UserCheck, ShieldAlert, Key } from 'lucide-react';
import './Auth.css';

// We will fetch roles dynamically from the database to ensure we get the correct cloned keys.

const Auth = () => {
  const [view, setView] = useState('login'); // login, signup, reset
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [availableRoles, setAvailableRoles] = useState([]);
  
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  React.useEffect(() => {
    const fetchRoles = async () => {
      const { data } = await supabase.from('roles').select('*');
      if (data && data.length > 0) {
        setAvailableRoles(data);
        // Default to a student role if available
        const defaultRole = data.find(r => r.descripcion?.toLowerCase().includes('estudiante') || r.nombre?.toLowerCase().includes('estudiante') || r.id_rol?.toLowerCase() === 'estudiante');
        if (defaultRole) {
          setRole(defaultRole.id_rol);
        } else {
          setRole(data[0].id_rol);
        }
      } else {
        // Fallback robusto en caso de que aún no existan
        setAvailableRoles([
          { id_rol: 'Estudiante', descripcion: 'Estudiante inscrito', nombre: 'Estudiante' },
          { id_rol: 'Docente', descripcion: 'Docente titular', nombre: 'Docente' },
          { id_rol: 'Admin', descripcion: 'Administrador del sistema', nombre: 'Administrador' }
        ]);
        setRole('Estudiante');
      }
    };
    fetchRoles();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: '', type: '' });
    
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setMessage({ text: error.message, type: 'error' });
    }
    setLoading(false);
  };

  const handleSignUp = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: '', type: '' });

    const { data: authData, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          nombre: name,
          full_name: name,
          id_rol: role,
          rol: role
        }
      }
    });

    if (error) {
      setMessage({ text: error.message, type: 'error' });
    } else {
      // OVERRIDE FORZOSO FRENTE A BUGS DEL TRIGGER CLONADO DE SUPABASE
      // Si RLS está off o permisivo, forzamos la actualización de lo que el trigger se comió.
      if (authData?.user) {
         try {
           await supabase.from('usuarios').update({ 
             nombre: name, 
             id_rol: role 
           }).eq('id_usuario', authData.user.id);
         } catch(e) {
           console.log("Aviso de db: ", e);
         }
      }

      setMessage({ 
        text: '¡Registro exitoso! Por favor, verifica tu correo electrónico para poder iniciar sesión.', 
        type: 'success' 
      });
      setView('login');
      setPassword('');
      setEmail('');
    }
    setLoading(false);
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ text: '', type: '' });

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/dashboard`
    });

    if (error) {
      setMessage({ text: error.message, type: 'error' });
    } else {
      setMessage({ 
        text: 'Te hemos enviado un enlace para recuperar tu contraseña al correo ingresado.', 
        type: 'success' 
      });
      setView('login');
    }
    setLoading(false);
  };

  const handleGoogleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin
      }
    });
    if (error) setMessage({ text: error.message, type: 'error' });
  };

  const toggleView = (newView) => {
    setView(newView);
    setMessage({ text: '', type: '' });
  };

  return (
    <div className="auth-container">
      <div className="auth-split-left">
        <div className="decorative-circle"></div>
        <h1>Instituto Dama</h1>
        <p>Potenciando la educación moderna. Ingresa para descubrir tu entorno virtual de aprendizaje de próxima generación.</p>
      </div>
      
      <div className="auth-split-right">
        <div className="auth-glass-box">
          <div className="auth-header">
            <h2>{view === 'login' ? 'Bienvenido de nuevo' : view === 'signup' ? 'Crea una cuenta' : 'Recuperar acceso'}</h2>
            <p>{view === 'login' ? 'Ingresa tus credenciales para continuar.' : view === 'signup' ? 'Regístrate en la plataforma.' : 'Te enviaremos un enlace mágico.'}</p>
          </div>

        {message.text && (
          <div className={`auth-message ${message.type}`}>
            {message.type === 'error' ? <ShieldAlert size={18} /> : <UserCheck size={18} />}
            <span>{message.text}</span>
          </div>
        )}

        {view === 'login' && (
          <form onSubmit={handleLogin} className="auth-form animate-fade-in">
            <div className="input-group">
              <Mail className="input-icon" size={18} />
              <input type="email" placeholder="Correo Electrónico" required value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div className="input-group">
              <Lock className="input-icon" size={18} />
              <input type="password" placeholder="Contraseña" required value={password} onChange={e => setPassword(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
              {loading ? 'Ingresando...' : 'Iniciar Sesión'}
            </button>
            <div className="auth-links">
              <span onClick={() => toggleView('reset')}>¿Olvidaste tu contraseña?</span>
              <span onClick={() => toggleView('signup')}>No tengo cuenta. Registrarme</span>
            </div>

            <hr style={{margin: '1rem 0', borderColor: 'var(--border-color)', opacity: 0.5}} />
            
            <button type="button" className="btn btn-outline" onClick={handleGoogleLogin}>
              Continuar con Google
            </button>
            <small style={{fontSize: '0.75rem', color: 'var(--text-secondary)', textAlign: 'center'}}>
              * Si inicias sesión con Google mediante este botón, entrarás directamente con el perfil de <strong>Estudiante</strong>. 
              Si eres docente o administrador, usa el registro manual.
            </small>
          </form>
        )}

        {view === 'signup' && (
          <form onSubmit={handleSignUp} className="auth-form animate-fade-in">
            <div className="input-group">
              <User className="input-icon" size={18} />
              <input type="text" placeholder="Nombre completo" required value={name} onChange={e => setName(e.target.value)} />
            </div>
            <div className="input-group">
              <Mail className="input-icon" size={18} />
              <input type="email" placeholder="Correo Electrónico" required value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <div className="input-group">
              <Lock className="input-icon" size={18} />
              <input type="password" placeholder="Contraseña" required value={password} onChange={e => setPassword(e.target.value)} />
            </div>
            <div className="input-group select-group">
              <Key className="input-icon" size={18} />
              <select value={role} onChange={e => setRole(e.target.value)} required>
                {availableRoles.map(r => (
                  <option key={r.id_rol} value={r.id_rol}>
                    {r.descripcion || r.nombre || r.id_rol}
                  </option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
              {loading ? 'Registrando...' : 'Registrar Cuenta'}
            </button>
            <div className="auth-links center">
              <span onClick={() => toggleView('login')}>Ya tengo una cuenta. Iniciar Sesión</span>
            </div>
            
            <hr style={{margin: '1rem 0', borderColor: 'var(--border-color)', opacity: 0.5}} />
            
            <button type="button" className="btn btn-outline" onClick={handleGoogleLogin}>
              Registrarse con Google
            </button>
            <small style={{fontSize: '0.75rem', color: 'var(--text-secondary)', textAlign: 'center'}}>
              * Al registrarte con Google se te asignará automáticamente el perfil de <strong>Estudiante</strong>. 
              Si eres docente o administrador, completa el formulario superior.
            </small>
          </form>
        )}

        {view === 'reset' && (
          <form onSubmit={handleReset} className="auth-form animate-fade-in">
            <p className="reset-desc">Ingresa tu correo electrónico asociado para enviarte un enlace mágico para reestablecer tu contraseña.</p>
            <div className="input-group">
              <Mail className="input-icon" size={18} />
              <input type="email" placeholder="Correo Electrónico" required value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary auth-submit" disabled={loading}>
              {loading ? 'Enviando enlace...' : 'Recuperar Contraseña'}
            </button>
            <div className="auth-links center">
              <span onClick={() => toggleView('login')}>Volver a Inicio de Sesión</span>
            </div>
          </form>
        )}
        </div>
      </div>
    </div>
  );
};

export default Auth;
