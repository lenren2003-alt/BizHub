import {useEffect} from 'react';
import {useSelector} from 'react-redux';
import {useNavigate} from 'react-router-dom';
import {BsPersonBadge,BsBook,BsRobot} from 'react-icons/bs';
import Header from './Header';
import Footer from './Footer';

const DEVELOPERS=[
    {key:'renad',name:'Renad',role:'Login, Registration & Admin',
      text:'Worked on the Login page, the Registration page and the Admin page.'},
    {key:'eithar',name:'Eithar',role:'Business Owner & Customer',
      text:'Worked on the Business Owner page and the Customer page.'},
];

const REFERENCES=[
    {name:'PostItApp',use:'reference project for the code structure, format and style'},
    {name:'React and Vite',use:'building and bundling the front end'},
    {name:'Redux Toolkit',use:'state management for users and the admin dashboard'},
    {name:'React Router',use:'page navigation and protected routes'},
    {name:'Formik and Yup',use:'form handling and validation'},
    {name:'Bootstrap, Reactstrap and React Icons',use:'layout components and icons'},
    {name:'Axios',use:'calls from the client to the server'},
    {name:'Express and Mongoose (MongoDB)',use:'the server, the API and the database models'},
    {name:'bcrypt and JSON Web Tokens',use:'password hashing and sign in tokens'},
    {name:'Vitest and React Testing Library',use:'automated tests'},
];

const AI_TOOLS=[
    {name:'Claude (Anthropic)',use:'helped in the design'},
    {name:'ChatGpt',use:'helped with solving errors'},
];

const Developers=()=>{
    const user=useSelector((state)=>state.user.user);
    const navigate=useNavigate();

    useEffect(()=>{
        if(!user?.email)
            navigate("/");
    },[user,navigate]);

    return(
        <div className='bh-page'>
            <Header showNav/>
            <main className='auth-main about-main'>
                <h1 className='auth-title'>About the Developers</h1>

                <p className='about-intro'>
                    BizHub Oman was built by a team of two. Here is who worked on which part of the app,
                    and the references and AI tools we used along the way.
                </p>

                <div className='about-grid'>
                    {DEVELOPERS.map((d)=>(
                        <div key={d.key} className='about-card'>
                            <span className='about-icon'>
                                <BsPersonBadge/>
                            </span>

                            <h2 className='about-card-title'>{d.name}</h2>
                            <p className='about-card-text mb-1'><strong>{d.role}</strong></p>
                            <p className='about-card-text mb-0'>{d.text}</p>
                        </div>
                    ))}
                </div>

                <div className='about-card about-mission mb-3'>
                    <span className='about-icon'>
                        <BsBook/>
                    </span>

                    <div>
                        <h2 className='about-card-title'>External References</h2>
                        <ul className='about-card-text mb-0 ps-3'>
                            {REFERENCES.map((r)=>(
                                <li key={r.name}><strong>{r.name}</strong> - {r.use}</li>
                            ))}
                        </ul>
                    </div>
                </div>

                <div className='about-card about-mission'>
                    <span className='about-icon'>
                        <BsRobot/>
                    </span>

                    <div>
                        <h2 className='about-card-title'>AI Tools Used</h2>
                        <ul className='about-card-text mb-0 ps-3'>
                            {AI_TOOLS.map((a)=>(
                                <li key={a.name}><strong>{a.name}</strong> - {a.use}</li>
                            ))}
                        </ul>
                    </div>
                </div>
            </main>
            <Footer/>
        </div>
    )
}

export default Developers;
