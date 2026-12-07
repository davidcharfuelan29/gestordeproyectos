
const project = require('../models/project.model');
const User = require('../models/user.model');
const UserProject = require('../models/userProject.model');
const ROLES = require('../utils/constants');

// proyectos.nombre es varchar(100) en PostgreSQL.
const MAX_NAME_LENGTH = 100;
// La descripción mantiene el límite actual de la validación (DataTypes.STRING).
const MAX_DESCRIPTION_LENGTH = 255;

// Crea un error con el código HTTP que debe devolver el controlador.
const createHttpError = (message, statusCode) => {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
};

const validateName = (nombre) => {
    if (typeof nombre !== 'string' || !nombre.trim()) {
        throw createHttpError('El nombre del proyecto es obligatorio', 400);
    }

    if (nombre.trim().length > MAX_NAME_LENGTH) {
        throw createHttpError(
            `El nombre no puede superar los ${MAX_NAME_LENGTH} caracteres`,
            400
        );
    }
};

const validateDescription = (descripcion) => {
    // La descripción puede ser null u omitirse según el modelo.
    if (descripcion === null || descripcion === undefined) {
        return;
    }

    if (typeof descripcion !== 'string') {
        throw createHttpError('La descripción debe ser un texto', 400);
    }

    if (descripcion.length > MAX_DESCRIPTION_LENGTH) {
        throw createHttpError(
            `La descripción no puede superar los ${MAX_DESCRIPTION_LENGTH} caracteres`,
            400
        );
    }
};

// Crear un proyecto
exports.createProject = async (data) => {
    try {
        const { nombre, descripcion, administrador_id } = data;

        validateName(nombre);
        validateDescription(descripcion);

        // Verificar que el administrador exista
        const admin = await User.findByPk(administrador_id);

        if (!admin) {
            throw createHttpError('Administrador no encontrado', 404);
        }

        // Verificar que tenga el rol de administrador
        if (admin.rol_id !== ROLES.ADMINISTRADOR) {
            throw createHttpError('El usuario no tiene permisos de administrador', 403);
        }

        const newProject = await project.create({
            nombre: nombre.trim(),
            descripcion,
            administrador_id
        });

        return newProject;

    } catch (error) {
        throw error;
    }
};


// Consultar los proyectos de un administrador
exports.getAllProjectsByAdministradorId = async (administrador_id) => {
    try {
        const projects = await project.findAll({
            where: { administrador_id },
            include: [
                {
                    model: User,
                    as: 'administrador',
                    attributes: ['id', 'nombre', 'email']
                },
                {
                    model: User,
                    as: 'usuarios',
                    attributes: ['id'],
                    through: { attributes: [] }
                }
            ]
        });

        // Se conserva el formato del proyecto y se agrega el conteo solicitado.
        return projects.map((projectFound) => {
            const projectData = projectFound.toJSON();
            const assignedUsers = Array.isArray(projectData.usuarios)
                ? projectData.usuarios
                : [];

            delete projectData.usuarios;
            projectData.usuarios_asignados = assignedUsers.length;

            return projectData;
        });

    } catch (error) {
        throw error;
    }
};


// Consultar los proyectos asignados a un usuario
exports.getProjectByuserId = async (userId) => {
    try {
        const user = await User.findByPk(userId, {
            include: [{
                model: project,
                as: 'proyectos'
            }]
        });

        if (!user) {
            throw createHttpError('Usuario no encontrado', 404);
        }

        return user.proyectos;

    } catch (error) {
        throw error;
    }
};


// Asignar un usuario a un proyecto
exports.assignUserToProject = async (data) => {
    try {
        const { usuario_id, proyecto_id, administrador_id } = data;

        const projectFound = await project.findByPk(proyecto_id);

        if (!projectFound) {
            throw createHttpError('Proyecto no encontrado', 404);
        }

        // Solo el administrador propietario puede asignar usuarios.
        if (Number(projectFound.administrador_id) !== Number(administrador_id)) {
            throw createHttpError('No tienes permisos para modificar este proyecto', 403);
        }

        const user = await User.findByPk(usuario_id, {
            attributes: ['id', 'rol_id', 'administrador_id']
        });

        if (!user) {
            throw createHttpError('Usuario no encontrado', 404);
        }

        // El usuario debe pertenecer al administrador autenticado.
        if (Number(user.administrador_id) !== Number(administrador_id)) {
            throw createHttpError('El usuario no pertenece a este administrador', 403);
        }

        // Solo se asignan usuarios con rol Usuario.
        if (Number(user.rol_id) !== ROLES.USUARIO) {
            throw createHttpError('Solo se pueden asignar usuarios con rol Usuario', 400);
        }

        // Evitar asignar dos veces el mismo usuario
        const [userProject, created] = await UserProject.findOrCreate({
            where: {
                usuario_id,
                proyecto_id
            },
            defaults: {
                usuario_id,
                proyecto_id
            }
        });

        if (!created) {
            throw createHttpError('El usuario ya está asignado a este proyecto', 409);
        }

        return userProject;

    } catch (error) {
        throw error;
    }
};


// Retirar un usuario de un proyecto (autoservicio del usuario)
exports.removeUserFromProject = async (data) => {
    try {
        const { usuario_id, proyecto_id } = data;

        const userProject = await UserProject.findOne({
            where: {
                usuario_id,
                proyecto_id
            }
        });

        if (!userProject) {
            throw createHttpError('El usuario no está asignado a este proyecto', 404);
        }

        await userProject.destroy();

        return { mensaje: 'Usuario retirado del proyecto correctamente' };

    } catch (error) {
        throw error;
    }
};


// Retirar un usuario de un proyecto (administrador propietario)
exports.removeUserFromProjectAsAdministrador = async (data) => {
    try {
        const { usuario_id, proyecto_id, administrador_id } = data;

        const projectFound = await project.findByPk(proyecto_id);

        if (!projectFound) {
            throw createHttpError('Proyecto no encontrado', 404);
        }

        // Solo el administrador propietario puede retirar asignaciones.
        if (Number(projectFound.administrador_id) !== Number(administrador_id)) {
            throw createHttpError('No tienes permisos para modificar este proyecto', 403);
        }

        const userProject = await UserProject.findOne({
            where: {
                usuario_id,
                proyecto_id
            }
        });

        if (!userProject) {
            throw createHttpError('El usuario no está asignado a este proyecto', 404);
        }

        await userProject.destroy();

        return { mensaje: 'Usuario retirado del proyecto correctamente' };

    } catch (error) {
        throw error;
    }
};


// Actualizar un proyecto
exports.updateProject = async (data) => {
    try {
        const { id, nombre, descripcion, administrador_id } = data;
        const hasNombre = nombre !== undefined;
        const hasDescripcion = descripcion !== undefined;

        if (!hasNombre && !hasDescripcion) {
            throw createHttpError(
                'Debes enviar al menos el nombre o la descripción del proyecto',
                400
            );
        }

        if (hasNombre) {
            validateName(nombre);
        }

        if (hasDescripcion) {
            validateDescription(descripcion);
        }

        // Verificar que el administrador autenticado siga existiendo y mantenga el rol.
        const admin = await User.findByPk(administrador_id);

        if (!admin) {
            throw createHttpError('Administrador no encontrado', 404);
        }

        if (admin.rol_id !== ROLES.ADMINISTRADOR) {
            throw createHttpError('El usuario no tiene permisos de administrador', 403);
        }

        const projectFound = await project.findByPk(id);

        if (!projectFound) {
            throw createHttpError('Proyecto no encontrado', 404);
        }

        // Solo el administrador propietario puede modificar el proyecto.
        if (Number(projectFound.administrador_id) !== Number(administrador_id)) {
            throw createHttpError('No tienes permisos para modificar este proyecto', 403);
        }

        // El administrador_id no se actualiza: se conserva el dueño original.
        const updateData = {};
        if (hasNombre) {
            updateData.nombre = nombre.trim();
        }
        if (hasDescripcion) {
            updateData.descripcion = descripcion;
        }

        await projectFound.update(updateData);

        return projectFound;

    } catch (error) {
        throw error;
    }
};


// Eliminar un proyecto
exports.deleteProject = async (id, administrador_id) => {
    try {
        const projectFound = await project.findByPk(id);

        if (!projectFound) {
            throw createHttpError('Proyecto no encontrado', 404);
        }

        // Solo el administrador propietario puede eliminar el proyecto.
        if (Number(projectFound.administrador_id) !== Number(administrador_id)) {
            throw createHttpError('No tienes permisos para eliminar este proyecto', 403);
        }

        await projectFound.destroy();

        return { mensaje: 'Proyecto eliminado correctamente' };

    } catch (error) {
        throw error;
    }
};


// Consultar un proyecto por su ID y verificar que el administrador sea el propietario
exports.getProjectById = async (id, administrador_id) => {
    try {
        const projectFound = await project.findByPk(id, {
            include: [
                {
                    model: User,
                    as: 'administrador',
                    attributes: ['id', 'nombre', 'email']
                },
                {
                    model: User,
                    as: 'usuarios',
                    attributes: ['id', 'nombre', 'email', 'rol_id'],
                    through: { attributes: [] }
                }
            ]
        });

        if (!projectFound) {
            throw createHttpError('Proyecto no encontrado', 404);
        }

        // Solo el administrador propietario puede consultar el detalle.
        if (Number(projectFound.administrador_id) !== Number(administrador_id)) {
            throw createHttpError('No tienes permisos para consultar este proyecto', 403);
        }

        return projectFound;

    } catch (error) {
        throw error;
    }
};
