// Variables globales
let adminUsers = [];
let editingAdminUserId = null;

// Cargar usuarios administradores
async function loadAdminUsers() {
    console.log('🔄 loadAdminUsers() llamada');
    try {
        console.log('📡 Haciendo fetch a api/admin_users.php...');
        const response = await fetch('api/admin_users.php');
        console.log('📥 Response status:', response.status);
        
        const result = await response.json();
        console.log('📦 Result:', result);
        
        if (result.success) {
            adminUsers = result.users;
            console.log('✅ Usuarios cargados:', adminUsers.length);
            renderAdminUsersTable();
        } else {
            console.error('❌ Error en result:', result.message);
            showMessage(result.message || 'Error al cargar usuarios', 'error');
        }
    } catch (error) {
        console.error('❌ Error loading admin users:', error);
        showMessage('Error al cargar usuarios', 'error');
    }
}

// Renderizar tabla de usuarios
function renderAdminUsersTable() {
    console.log('🎨 renderAdminUsersTable() llamada');
    const tbody = document.getElementById('adminUsersTableBody');
    console.log('📋 tbody element:', tbody);
    
    if (!tbody) {
        console.error('❌ No se encontró el elemento adminUsersTableBody');
        return;
    }
    
    if (adminUsers.length === 0) {
        console.log('⚠️ No hay usuarios para mostrar');
        tbody.innerHTML = `
            <tr>
                <td colspan="8" style="text-align: center; padding: 40px; color: #999;">
                    <i class="fas fa-users" style="font-size: 48px; margin-bottom: 10px; display: block;"></i>
                    No hay usuarios registrados
                </td>
            </tr>
        `;
        return;
    }
    
    console.log('✅ Renderizando', adminUsers.length, 'usuarios');
    tbody.innerHTML = adminUsers.map(user => `
        <tr>
            <td>${user.id}</td>
            <td><strong>${user.username}</strong></td>
            <td>${user.full_name}</td>
            <td>${user.email || '-'}</td>
            <td>
                <span class="badge ${user.role === 'superadmin' ? 'badge-primary' : 'badge-secondary'}">
                    ${user.role === 'superadmin' ? 'Super Admin' : 'Admin'}
                </span>
            </td>
            <td>
                <span class="badge ${user.status === 'active' ? 'badge-success' : 'badge-danger'}">
                    ${user.status === 'active' ? 'Activo' : 'Inactivo'}
                </span>
            </td>
            <td>${user.last_login ? new Date(user.last_login).toLocaleString('es-ES') : 'Nunca'}</td>
            <td>
                <button class="btn-icon" onclick="editAdminUser(${user.id})" title="Editar">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn-icon btn-danger" onclick="deleteAdminUser(${user.id})" title="Eliminar">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        </tr>
    `).join('');
    console.log('✅ Tabla renderizada');
}

// Abrir modal para agregar usuario
function openAddAdminUserModal() {
    editingAdminUserId = null;
    document.getElementById('adminUserModalTitle').textContent = 'Nuevo Usuario Administrador';
    document.getElementById('adminUserForm').reset();
    document.getElementById('adminUserId').value = '';
    document.getElementById('adminPassword').required = true;
    document.getElementById('passwordRequired').textContent = '*';
    document.getElementById('adminUserModal').classList.add('show');
}

// Editar usuario
function editAdminUser(userId) {
    const user = adminUsers.find(u => u.id === userId);
    if (!user) return;
    
    editingAdminUserId = userId;
    document.getElementById('adminUserModalTitle').textContent = 'Editar Usuario Administrador';
    document.getElementById('adminUserId').value = user.id;
    document.getElementById('adminUsername').value = user.username;
    document.getElementById('adminFullName').value = user.full_name;
    document.getElementById('adminEmail').value = user.email || '';
    document.getElementById('adminPassword').value = '';
    document.getElementById('adminPassword').required = false;
    document.getElementById('passwordRequired').textContent = '';
    document.getElementById('adminRole').value = user.role;
    document.getElementById('adminStatus').value = user.status;
    document.getElementById('adminUserModal').classList.add('show');
}

// Cerrar modal
function closeAdminUserModal() {
    document.getElementById('adminUserModal').classList.remove('show');
    editingAdminUserId = null;
}

// Guardar usuario (crear o actualizar)
async function saveAdminUser(e) {
    e.preventDefault();
    
    const userId = document.getElementById('adminUserId').value;
    const username = document.getElementById('adminUsername').value.trim();
    const fullName = document.getElementById('adminFullName').value.trim();
    const email = document.getElementById('adminEmail').value.trim();
    const password = document.getElementById('adminPassword').value;
    const role = document.getElementById('adminRole').value;
    const status = document.getElementById('adminStatus').value;
    
    // Validaciones
    if (!username || !fullName) {
        showMessage('Usuario y nombre completo son requeridos', 'error');
        return;
    }
    
    if (!userId && !password) {
        showMessage('La contraseña es requerida para nuevos usuarios', 'error');
        return;
    }
    
    if (password && password.length < 6) {
        showMessage('La contraseña debe tener al menos 6 caracteres', 'error');
        return;
    }
    
    const data = {
        username,
        full_name: fullName,
        email: email || null,
        role,
        status
    };
    
    if (password) {
        data.password = password;
    }
    
    try {
        let response;
        
        if (userId) {
            // Actualizar
            data.id = parseInt(userId);
            response = await fetch('api/admin_users.php', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
        } else {
            // Crear
            response = await fetch('api/admin_users.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            });
        }
        
        const result = await response.json();
        
        if (result.success) {
            showMessage(result.message, 'success');
            closeAdminUserModal();
            loadAdminUsers();
        } else {
            showMessage(result.message || 'Error al guardar usuario', 'error');
        }
    } catch (error) {
        console.error('Error saving admin user:', error);
        showMessage('Error al guardar usuario', 'error');
    }
}

// Inicializar event listeners cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    const adminUserForm = document.getElementById('adminUserForm');
    if (adminUserForm) {
        adminUserForm.addEventListener('submit', saveAdminUser);
    }
});

// Eliminar usuario
async function deleteAdminUser(userId) {
    const user = adminUsers.find(u => u.id === userId);
    if (!user) return;
    
    if (!confirm(`¿Estás seguro de que deseas eliminar al usuario "${user.username}"?`)) {
        return;
    }
    
    try {
        const response = await fetch('api/admin_users.php', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: userId })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showMessage(result.message, 'success');
            loadAdminUsers();
        } else {
            showMessage(result.message || 'Error al eliminar usuario', 'error');
        }
    } catch (error) {
        console.error('Error deleting admin user:', error);
        showMessage('Error al eliminar usuario', 'error');
    }
}
