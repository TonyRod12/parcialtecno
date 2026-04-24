import * as userService from '../services/userServices.js';

export const getObtenerUsuarios = async (req, res, next) => {
    try {
        const users = await userService.getAllUsers();
        res.status(200).json(users);
    } catch (err) {
        next(err);
    }
};

export const getUsuarioPorCorreo = async (req, res, next) => {
    try {
        const { correo } = req.params;
        const user = await userService.getUserByCorreo(correo);
        if (!user) {
            const error = new Error('Usuario no encontrado');
            error.statusCode = 404;
            throw error;
        }
        res.status(200).json(user);
    } catch (err) {
        next(err);
    }
};

export const postCrearUsuario = async (req, res, next) => {
    try {
        const { nombre, documento, carnet, email, contrasenia } = req.body;
        const newUser = await userService.createUser(nombre, documento, carnet, email, contrasenia);
        res.status(201).json(newUser);
    } catch (err) {
        next(err);
    }
};

export const putActualizarUsuario = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { nombre, documento, carnet, email, contrasenia } = req.body;
        const updatedUser = await userService.updateUser(id, nombre, documento, carnet, email, contrasenia);
        if (!updatedUser) {
            const error = new Error('No se pudo actualizar, usuario no encontrado');
            error.statusCode = 404;
            throw error;
        }
        res.status(200).json(updatedUser);
    } catch (err) {
        next(err);
    }
};

export const deleteEliminarUsuario = async (req, res, next) => {
    try {
        const { id } = req.params;
        const deletedUser = await userService.deleteUser(id);
        if (!deletedUser) {
            const error = new Error('Usuario no encontrado');
            error.statusCode = 404;
            throw error;
        }
        res.status(200).json({ message: 'Usuario eliminado correctamente' });
    } catch (err) {
        next(err);
    }
};