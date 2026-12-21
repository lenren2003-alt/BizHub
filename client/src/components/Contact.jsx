import {useEffect,useState} from 'react';
import {useDispatch,useSelector} from 'react-redux';
import {useNavigate} from 'react-router-dom';
import {Alert,Button,FormGroup,Spinner} from 'reactstrap';
import {Formik,Form,Field,ErrorMessage} from 'formik';
import {CONTACT_INFO} from '../constants/contact';
import {sendMessage} from '../features/MessageSlice';
import AdminContacts from './AdminContacts';
import MyMessages from './MyMessages';
import {ContactValidation} from '../validations/ContactValidation';
import Header from './Header';
import Footer from './Footer';

const Icon=({children})=>(
    <span className='about-icon'>
        <svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='currentColor'
            strokeWidth='1.8' strokeLinecap='round' strokeLinejoin='round'>
            {children}
        </svg>
    </span>
);

const INFO=[
    {label:'PHONE',key:'phone',
      icon:<path d='M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z'/>},
    {label:'EMAIL',key:'email',
      icon:<><rect x='3' y='5' width='18' height='14' rx='2'/><path d='M3 7l9 6 9-6'/></>},
    {label:'OFFICE',key:'office',
      icon:<><path d='M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z'/><circle cx='12' cy='10' r='2.5'/></>},
    {label:'WORKING HOURS',key:'hours',
      icon:<><circle cx='12' cy='12' r='9'/><path d='M12 7v5l3 2'/></>},
];

// what the message is about (radio buttons in the form)
const KINDS=[
    {value:'complaint',label:'Complaint'},
    {value:'question',label:'Question'},
    {value:'suggestion',label:'Suggestion'},
];

const Contact=()=>{
    const user=useSelector((state)=>state.user.user);
    const navigate=useNavigate();
    const dispatch=useDispatch();
    const [info,setInfo]=useState({type:'',text:''});
    const contactInfo=CONTACT_INFO;

    // same guard as Home: if the user signs out, go back to login
    useEffect(()=>{
        if(!user?.email)
            navigate("/");
    },[user,navigate])

    // send the message to the server, the admin reads it in Contact Us
    const handleSend=async(values,{resetForm,setSubmitting})=>{
        setInfo({type:'',text:''});
        try{
            const data=await dispatch(sendMessage(values)).unwrap();
            resetForm({values:{...values,subject:'',message:''}}); // keep name and email
            setInfo({type:'success',text:data.message});
        }
        catch(error){
            setInfo({type:'danger',text:error});
        }
        setSubmitting(false);
    }

    if(!user?.email) return null;

    return(
        <div className='bh-page'>
            <Header showNav/>
            {user.role==='admin'?<AdminContacts/>:(
            <main className='auth-main about-main'>
                <h1 className='auth-title'>Contact Us</h1>
                <p className='about-intro'>
                    Questions about a booking, a business listing or your account?<br/>
                    Reach the BizHub Oman team below or send us a message.
                </p>

                <div className='row g-3'>
                    <div className='col-12 col-md-5'>
                        <div className='contact-info-list'>
                            {INFO.map((i)=>(
                                <div key={i.label} className='about-card contact-info'>
                                    <Icon>{i.icon}</Icon>
                                    <div>
                                        <div className='contact-label'>{i.label}</div>
                                        <div className='contact-value'>{contactInfo[i.key]}</div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className='col-12 col-md-7'>
                        <div className='about-card contact-form-card'>
                            <h2 className='about-card-title mt-0'>Send us a message</h2>
                            <Formik
                                initialValues={{name:user.uname||'',email:user.email||'',kind:'complaint',subject:'',message:''}}
                                validationSchema={ContactValidation}
                                onSubmit={handleSend}
                            >
                                {({isSubmitting})=>(
                                    <Form>
                                        {info.text&&(<Alert color={info.type} className='py-2'>{info.text}</Alert>)}
                                        <div className='row g-2'>
                                            <div className='col-12 col-sm-6'>
                                                <label className='contact-label' htmlFor='name'>FULL NAME</label>
                                                <Field id='name' name="name" placeholder="Enter your name" className='form-control bh-input'/>
                                                <ErrorMessage name="name" component="p" className='bh-error'/>
                                            </div>
                                            <div className='col-12 col-sm-6'>
                                                <label className='contact-label' htmlFor='email'>EMAIL</label>
                                                <Field id='email' name="email" type="email" placeholder="user@gmail.com" className='form-control bh-input'/>
                                                <ErrorMessage name="email" component="p" className='bh-error'/>
                                            </div>
                                        </div>
                                        <FormGroup className='mt-2 mb-2'>
                                            <label className='contact-label'>THIS MESSAGE IS A</label>
                                            <div role='radiogroup' aria-label='Message type'>
                                                {KINDS.map((k)=>(
                                                    <div key={k.value} className='form-check form-check-inline'>
                                                        <Field id={`kind-${k.value}`} type='radio' name='kind' value={k.value} className='form-check-input'/>
                                                        <label className='form-check-label' htmlFor={`kind-${k.value}`}>{k.label}</label>
                                                    </div>
                                                ))}
                                            </div>
                                            <ErrorMessage name='kind' component='p' className='bh-error'/>
                                        </FormGroup>
                                        <FormGroup className='mt-2 mb-2'>
                                            <label className='contact-label' htmlFor='subject'>SUBJECT</label>
                                            <Field id='subject' name="subject" placeholder="e.g. Problem with a booking" className='form-control bh-input'/>
                                            <ErrorMessage name="subject" component="p" className='bh-error'/>
                                        </FormGroup>
                                        <FormGroup className='mb-3'>
                                            <label className='contact-label' htmlFor='message'>MESSAGE</label>
                                            <Field as="textarea" id='message' name="message" rows={5} placeholder="Write your message here..." className='form-control bh-input'/>
                                            <ErrorMessage name="message" component="p" className='bh-error'/>
                                        </FormGroup>
                                        <Button type="submit" className='bh-btn w-100' disabled={isSubmitting}>
                                            {isSubmitting?<Spinner size="sm"/>:"Send message"}
                                        </Button>
                                    </Form>
                                )}
                            </Formik>
                        </div>
                    </div>
                </div>

                <MyMessages/>
            </main>
            )}
            <Footer/>
        </div>
    )
}
export default Contact;
