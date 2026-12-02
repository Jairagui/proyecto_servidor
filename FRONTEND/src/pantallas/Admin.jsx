import { useEffect, useState } from 'react';
import * as api from '../api';
import { useApp } from '../context/AppContext';

// pantalla del admin con tres pestañas
export default function Admin() {
  const [pestana, setPestana] = useState('productos');

  return (
      <div>
        <h1>Panel de administración</h1>
        <div className="pestanas">
          <button className={pestana === 'productos' ? 'activa' : ''} onClick={() => setPestana('productos')}>Productos</button>
          <button className={pestana === 'usuarios' ? 'activa' : ''} onClick={() => setPestana('usuarios')}>Usuarios</button>
          <button className={pestana === 'pedidos' ? 'activa' : ''} onClick={() => setPestana('pedidos')}>Pedidos</button>
        </div>

        {pestana === 'productos' && <AdminProductos />}
        {pestana === 'usuarios' && <AdminUsuarios />}
        {pestana === 'pedidos' && <AdminPedidos />}
      </div>
  );
}

// pestaña de productos, aqui el admin agrega, edita y borra

const TALLAS = ['XS', 'S', 'M', 'L', 'XL', 'U'];

// tallas guarda las que estan marcadas con su cantidad, ej. { M: '3', L: '2' }
const formVacio = { name: '', description: '', price: '', stock: '', tallas: {} };

const ESTADOS = ['pendiente', 'pagado', 'enviado', 'entregado', 'cancelado'];

function AdminProductos() {
  const [productos, setProductos] = useState([]);
  const [form, setForm] = useState(formVacio);
  const [editandoId, setEditandoId] = useState(null);
  const [panelAbierto, setPanelAbierto] = useState(false);
  const [foto, setFoto] = useState(null);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  function cargar() {
    api.listarProductos().then((data) => setProductos(data));
  }

  useEffect(() => {
    cargar();
  }, []);

  function nuevo() {
    setEditandoId(null);
    setForm(formVacio);
    setFoto(null);
    setError('');
    setPanelAbierto(true);
  }

  // abre el panel con los datos del producto para editarlo
  function editar(p) {
    const tallas = {};
    (p.stockBySize || []).forEach((t) => (tallas[t.size] = t.stock));
    setEditandoId(p._id);
    setForm({ name: p.name, description: p.description || '', price: p.price, stock: p.stock, tallas: tallas });
    setFoto(null);
    setError('');
    setPanelAbierto(true);
  }

  // marca o desmarca una talla
  function marcarTalla(t) {
    const tallas = { ...form.tallas };
    if (t in tallas) delete tallas[t];
    else tallas[t] = '';
    setForm({ ...form, tallas: tallas });
  }

  function cambiarCantidadTalla(t, valor) {
    setForm({ ...form, tallas: { ...form.tallas, [t]: valor } });
  }

  // cuantas piezas llevamos repartidas en las tallas
  let asignadas = 0;
  for (const t in form.tallas) asignadas += Number(form.tallas[t] || 0);

  async function guardar(e) {
    e.preventDefault();
    setError('');

    if (Object.keys(form.tallas).length === 0) return setError('Elige al menos una talla');
    if (asignadas > Number(form.stock)) return setError('Las tallas suman más que el stock total');

    const datos = {
      name: form.name,
      description: form.description,
      price: Number(form.price),
      stock: Number(form.stock),
      // las tallas marcadas con su cantidad, ej. [{ size: 'M', stock: 3 }]
      stockBySize: TALLAS.filter((t) => t in form.tallas).map((t) => ({ size: t, stock: Number(form.tallas[t] || 0) })),
    };

    try {
      let producto;
      if (editandoId) {
        producto = await api.editarProducto(editandoId, datos);
        setMensaje('Producto actualizado');
      } else {
        producto = await api.crearProducto(datos);
        setMensaje('Producto agregado');
      }
      // si escogio una foto la subimos ya que el producto existe
      if (foto) await api.subirImagen(producto._id, foto);
      setPanelAbierto(false);
      cargar();
    } catch (err) {
      setError(err.message);
    }
  }

  async function borrar(p) {
    if (!confirm('¿Borrar ' + p.name + '?')) return;
    await api.borrarProducto(p._id);
    setMensaje('Producto eliminado');
    cargar();
  }

  return (
      <>
        <div className="titulo-seccion">
          <p className="nota">{productos.length} productos</p>
          <button className="btn" onClick={nuevo}>+ Agregar producto</button>
        </div>

        {mensaje && <p className="mensaje ok">{mensaje}</p>}

        <div className="grid">
          {productos.map((p) => (
              <div key={p._id} className="tarjeta">
                <div className="foto">{p.imageUrl ? <img src={p.imageUrl} alt={p.name} /> : 'Imagen'}</div>
                <h3>{p.name}</h3>
                <p className="tallas">{(p.stockBySize || []).map((t) => t.size + ': ' + t.stock).join(' · ')}</p>
                <p className="precio">{api.formatoPrecio(p.price)}</p>
                <p className="nota">Stock: {p.stock}</p>
                <button className="btn btn-chico btn-borde" onClick={() => editar(p)}>Editar</button>
                <button className="btn-link" onClick={() => borrar(p)}>Borrar</button>
              </div>
          ))}
        </div>

        {panelAbierto && (
            <>
              <div className="fondo-oscuro" onClick={() => setPanelAbierto(false)} />
              <form className="panel-lateral" onSubmit={guardar}>
                <div className="titulo-seccion">
                  <h2>{editandoId ? 'Editar producto' : 'Nuevo producto'}</h2>
                  <button type="button" className="icono-boton" onClick={() => setPanelAbierto(false)}>✕</button>
                </div>

                <label>Nombre</label>
                <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                <label>Descripción</label>
                <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                <label>Precio</label>
                <input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
                <label>Stock</label>
                <input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
                <label>Tallas</label>
                {TALLAS.map((t) => (
                    <div key={t} className="talla-fila">
                      <label className="check">
                        <input type="checkbox" checked={t in form.tallas} onChange={() => marcarTalla(t)} />
                        {t}
                      </label>
                      {t in form.tallas && (
                          <input
                              type="number"
                              min="0"
                              placeholder="Cantidad"
                              value={form.tallas[t]}
                              onChange={(e) => cambiarCantidadTalla(t, e.target.value)}
                          />
                      )}
                    </div>
                ))}
                <p className={asignadas > Number(form.stock || 0) ? 'mensaje error' : 'nota'}>
                  Asignadas: {asignadas} de {form.stock || 0}
                </p>

                <label>Foto (jpg, png o webp, máximo 2 MB)</label>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFoto(e.target.files[0])} />

                {error && <p className="mensaje error">{error}</p>}

                <button className="btn">{editandoId ? 'Guardar cambios' : 'Agregar'}</button>
              </form>
            </>
        )}
      </>
  );
}

// pestaña de usuarios, aqui el admin cambia el rol

function AdminUsuarios() {
  const { usuario } = useApp();
  const [usuarios, setUsuarios] = useState([]);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  function cargar() {
    api.listarUsuarios().then((data) => setUsuarios(data));
  }

  useEffect(() => {
    cargar();
  }, []);

  async function cambiarRol(u, role) {
    setMensaje('');
    setError('');
    try {
      await api.cambiarRol(u.id, role);
      setMensaje(`${u.name} ahora es ${role}`);
    } catch (err) {
      // por ejemplo si el admin se quiere quitar su propio rol
      setError(err.message);
    }
    cargar();
  }

  return (
      <div className="panel">
        <h2>Usuarios</h2>
        {mensaje && <p className="mensaje ok">{mensaje}</p>}
        {error && <p className="mensaje error">{error}</p>}
        <table>
          <thead>
          <tr>
            <th>Nombre</th>
            <th>Correo</th>
            <th>Rol</th>
          </tr>
          </thead>
          <tbody>
          {usuarios.map((u) => (
              <tr key={u.id}>
                <td>{u.name} {u.id === usuario.id && '(tú)'}</td>
                <td>{u.email}</td>
                <td>
                  <select value={u.role} onChange={(e) => cambiarRol(u, e.target.value)}>
                    <option value="customer">customer</option>
                    <option value="admin">admin</option>
                  </select>
                </td>
              </tr>
          ))}
          </tbody>
        </table>
        <p className="nota">Si le quitas el rol de admin a alguien pierde los permisos al momento. Su menú se actualiza cuando recarga la página.</p>
      </div>
  );
}

// pestaña de pedidos, muestra todos los pedidos de la tienda

function AdminPedidos() {
  const [pedidos, setPedidos] = useState([]);
  const [error, setError] = useState('');

  function cargar() {
    api.todosLosPedidos().then((data) => setPedidos(data));
  }

  useEffect(() => {
    cargar();
  }, []);

  async function cambiarEstado(p, status) {
    setError('');
    if (status === 'cancelado' && !confirm('¿Cancelar el pedido? Las piezas regresan al stock')) return;
    try {
      await api.cambiarEstado(p._id, status);
    } catch (err) {
      setError(err.message);
    }
    cargar();
  }

  return (
      <div>
        {error && <p className="mensaje error">{error}</p>}
        {pedidos.length === 0 && <p className="mensaje">Todavía no hay pedidos.</p>}
        {pedidos.map((p) => (
            <div key={p._id} className="panel pedido">
              <div className="pedido-encabezado">
            <span>
              {p.userId ? p.userId.name + ' (' + p.userId.email + ')' : 'Usuario eliminado'} - {new Date(p.createdAt).toLocaleDateString('es-MX')}
            </span>
                <strong>{api.formatoPrecio(p.total)}</strong>
              </div>
              <ul>
                {p.items.map((item, i) => (
                    <li key={i}>
                      {item.quantity} x {item.name} {item.size && '(talla ' + item.size + ')'} - {api.formatoPrecio(item.price)} c/u
                    </li>
                ))}
              </ul>
              {/* un pedido cancelado ya no se puede cambiar */}
              <select value={p.status} disabled={p.status === 'cancelado'} onChange={(e) => cambiarEstado(p, e.target.value)}>
                {ESTADOS.map((e) => (
                    <option key={e} value={e}>{e}</option>
                ))}
              </select>
            </div>
        ))}
      </div>
  );
}