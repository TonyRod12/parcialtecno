import { pool } from '../db.js';
import bcrypt from 'bcryptjs';

export const getAllUsers = async () => {
    const result = await pool.query('SELECT * FROM usuarios');
    return result.rows;
};

export const getUserByCorreo = async (correo) => {
    const result = await pool.query('SELECT * FROM usuarios WHERE correo = $1', [correo]);
    return result.rows[0];
};

export const createUser = async (nombre, documento, carnet, email, contrasenia) => {
    const SALT_ROUNDS = 10;
    const salt = await bcrypt.genSaltSync(SALT_ROUNDS); // Usar genSaltSync para consistencia o await con genSalt
    const contraseniaHashed = bcrypt.hashSync(contrasenia, salt);

    // Corregido: Una sola declaración de result y usando la contraseña hasheada
    const result = await pool.query(`
        INSERT INTO usuarios (nombre, documento, carnet, correo, password)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
    `, [nombre, documento, carnet, email, contraseniaHashed]);
    
    return result.rows[0];
};

