import * as yup from 'yup';

export const ContactValidation=yup.object().shape({
    name:yup.string().required("Full name is required..").min(3,"Name must be at least 3 chars"),
    email:yup.string().required("Email is required..").email("Enter valid email.."),
    kind:yup.string().required("Choose what this message is about..").oneOf(['complaint','question','suggestion'],"Choose one option"),
    subject:yup.string().required("Subject is required.."),
    message:yup.string().required("Write your message..").min(10,"Message must be at least 10 chars"),
});
