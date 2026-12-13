import * as yup from 'yup';

const omanPhone = /^(\+968\s?)?[279]\d{7}$/;

export const ProfileValidation = yup.object().shape({
    uname: yup.string().required("Full name is required..").min(3, "Name must be at least 3 chars"),
    phone: yup.string().required("Phone number is required..").matches(omanPhone, "Enter a valid Omani number"),
    area: yup.string().required("Select your area.."),
    // business owners only, left empty by customers
    homeServiceKm: yup.number()
        .transform((v, original) => (original === '' || original === null ? undefined : v))
        .typeError("Enter a number of km").min(0, "Cannot be negative").max(100, "100 km at most"),
});

export const PasswordValidation = yup.object().shape({
    password: yup.string().required("Enter password..").min(6, "Password must be at least 6 chars"),
    cpassword: yup.string().required("Confirm your password..").oneOf([yup.ref("password")], "Passwords must match"),
});
