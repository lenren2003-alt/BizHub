import 'bootstrap/dist/css/bootstrap.min.css';
import './index.css'
import Login from './components/Login'
import Home from './components/Home'
import Registration from './components/Registration'
import About from './components/About'
import Profile from './components/Profile'
import Contact from './components/Contact'
import Developers from './components/Developers'
import BusinessPage from './components/BusinessPage'
import ForgotPassword from './components/ForgotPassword'
import {BrowserRouter,Routes,Route,Navigate} from 'react-router-dom'
import {useSelector} from 'react-redux'

function App(){
  const email=useSelector((state)=>state.user.user.email);
  return(
    <BrowserRouter>
      <Routes>
        <Route path="/" element={email?<Navigate to="/home" replace/>:<Login/>}/>
        <Route path="/home" element={email?<Home/>:<Navigate to="/" replace/>}/>
        <Route path="/about" element={email?<About/>:<Navigate to="/" replace/>}/>
        <Route path="/contact" element={email?<Contact/>:<Navigate to="/" replace/>}/>
        <Route path="/developers" element={email?<Developers/>:<Navigate to="/" replace/>}/>
        <Route path="/profile" element={email?<Profile/>:<Navigate to="/" replace/>}/>
        <Route path="/business/:id" element={email?<BusinessPage/>:<Navigate to="/" replace/>}/>
        <Route path="/forgot" element={email?<Navigate to="/home" replace/>:<ForgotPassword/>}/>
        <Route path="/register" element={<Registration/>}/>
        <Route path="*" element={<Navigate to={email?"/home":"/"} replace/>}/>
      </Routes>
    </BrowserRouter>
  )
}
export default App