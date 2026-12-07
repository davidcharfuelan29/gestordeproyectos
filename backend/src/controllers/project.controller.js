
const projectService = require('../services/project.service');

// Envía el código HTTP adecuado sin exponer detalles internos en errores 500.
const sendError = (res, err) => {
    const statusCode = err.statusCode || 500;
    const message = statusCode === 500
        ? 'Error interno del servidor'
        : err.message;

    if (statusCode >= 500) {
        console.error('Error inesperado en el módulo de proyectos:', err);
    }

    return res.status(statusCode).json({ message });
};

// Crear proyecto
exports.createProject = async (req, res) => {
    try {
        const { nombre, descripcion } = req.body;
        const administrador_id = req.user.id;

        const newProject = await projectService.createProject({
            nombre,
            descripcion,
            administrador_id
        });

        res.status(201).json({
            message: 'Proyecto creado con éxito',
            project: newProject
        });

    } catch (err) {
        sendError(res, err);
    }
};


// Consultar los proyectos del administrador autenticado
exports.getAllProjectsByAdministradorId = async (req, res) => {
    try {
        const administrador_id = req.user.id;
        const projects = await projectService.getAllProjectsByAdministradorId(administrador_id);

        res.status(200).json({
            message: 'Proyectos consultados con éxito',
            projects
        });

    } catch (err) {
        sendError(res, err);
    }
};


// Consultar proyectos asociados al usuario autenticado
exports.getAllProjectsByUserId = async (req, res) => {
    try {
        const userId = req.user.id;

        const projects = await projectService.getProjectByuserId(userId);

        res.status(200).json({
            message: 'Proyectos consultados con éxito',
            projects
        });

    } catch (err) {
        sendError(res, err);
    }
};


// Asignar usuario a un proyecto
exports.assignUserToProject = async (req, res) => {
    try {
        const proyecto_id = req.params.id;
        const { usuario_id } = req.body;
        const administrador_id = req.user.id;

        const assignment = await projectService.assignUserToProject({
            usuario_id,
            proyecto_id,
            administrador_id
        });

        res.status(201).json({
            message: 'Usuario asignado al proyecto con éxito',
            assignment
        });

    } catch (err) {
        sendError(res, err);
    }
};


// Retirar un usuario asignado a un proyecto (administrador propietario)
exports.removeAssignedUser = async (req, res) => {
    try {
        const proyecto_id = req.params.id;
        const usuario_id = req.params.usuarioId;
        const administrador_id = req.user.id;

        const result = await projectService.removeUserFromProjectAsAdministrador({
            usuario_id,
            proyecto_id,
            administrador_id
        });

        res.status(200).json({
            message: 'Usuario retirado del proyecto con éxito',
            result
        });

    } catch (err) {
        sendError(res, err);
    }
};


// Retirar usuario de un proyecto
exports.disassociateProjectFromUser = async (req, res) => {
    try {
        const usuario_id = req.user.id;
        const proyecto_id = req.params.id;

        const result = await projectService.removeUserFromProject({
            usuario_id,
            proyecto_id
        });

        res.status(200).json({
            message: 'Usuario retirado del proyecto con éxito',
            result
        });

    } catch (err) {
        sendError(res, err);
    }
};


// Actualizar proyecto
exports.updateProject = async (req, res) => {
    try {
        const { id } = req.params;
        const { nombre, descripcion } = req.body;
        const administrador_id = req.user.id;

        const updatedProject = await projectService.updateProject({
            id,
            nombre,
            descripcion,
            administrador_id
        });

        res.status(200).json({
            message: 'Proyecto actualizado con éxito',
            project: updatedProject
        });

    } catch (err) {
        sendError(res, err);
    }
};


// Eliminar proyecto
exports.deleteProject = async (req, res) => {
    try {
        const { id } = req.params;
        const administrador_id = req.user.id;

        const result = await projectService.deleteProject(id, administrador_id);

        res.status(200).json({
            message: 'Proyecto eliminado con éxito',
            result
        });

    } catch (err) {
        sendError(res, err);
    }
};


// Consultar proyecto por ID
exports.getProjectById = async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.user.id;

        const project = await projectService.getProjectById(id, userId);

        res.status(200).json({
            message: 'Proyecto consultado con éxito',
            project
        });

    } catch (err) {
        sendError(res, err);
    }
};
