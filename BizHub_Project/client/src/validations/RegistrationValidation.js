import * as yup from 'yup';

// Omani mobile/landline: 8 digits starting with 2, 7 or 9, optional +968
const omanPhone = /^(\+968\s?)?[279]\d{7}$/;

const base = {
    uname: yup.string().required("Full name is required..").min(3, "Name must be at least 3 chars"),
    phone: yup.string().required("Phone number is required..").matches(omanPhone, "Enter a valid Omani number"),
    password: yup.string().required("Enter password..").min(6, "Password must be at least 6 chars"),
    cpassword: yup.string().required("Confirm your password..").oneOf([yup.ref("password")], "Passwords must match"),
    area: yup.string().required("Select your area.."),
};
const email = yup.string().required("Email is required..").email("Enter valid email..");

// One schema per tab on the registration page
export const RegistrationValidation = {
    customer: yup.object().shape({ ...base, email }),
    business: yup.object().shape({
        ...base,
        email,
        businessName: yup.string().required("Business name is required.."),
        businessCategory: yup.string().required("Business category is required.."),
    }),
    admin: yup.object().shape({
        ...base,
        email,
        adminCode: yup.string().required("Admin code is required.."),
    }),
};
