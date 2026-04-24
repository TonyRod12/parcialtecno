import { body, validationResult } from 'express-validator';

export const runValidations = (validations) => {
    return async (req, res, next) => {
        for (const validation of validations) {
            await validation.run(req);
        }

        const errors = validationResult(req);
        if (errors.isEmpty()) {
            return next();
        }

        return res.status(400).json({ 
            status: 'error',
            errors: errors.array() 
        });
    };
};


export const createUserValidator = () => [
    body('nombre').trim().notEmpty().withMessage('El nombre es obligatorio'),
    body('documento').trim().notEmpty().withMessage('El documento es obligatorio'),
    body('carnet').trim().notEmpty().withMessage('El carnet es obligatorio'),
    body('email').trim().isEmail().withMessage('El email no es válido'),
    body('contrasenia').trim().isLength({ min: 6 }).withMessage('La contraseña debe tener al menos 6 caracteres')
];