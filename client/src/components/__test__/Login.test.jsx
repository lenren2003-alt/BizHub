import { describe,it,expect } from "vitest";
import { render,screen } from "@testing-library/react";
import Login from "../Login";
import userEvent from "@testing-library/user-event";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";

const store=configureStore({
    reducer:{
        user:(state={
            isLoading:false,
            isError:false,
            isSucess:false,
            user:{},
            message:""
        })=>state
    }
});

describe("Login Data",()=>{
    const renderLogin=()=>{
        render(
            <Provider store={store}>
                <BrowserRouter>
                    <Login/>
                </BrowserRouter>
            </Provider>
        )
    }
    it("Email Format",async()=>{
        renderLogin();
        const user=userEvent.setup();
        const emailInput=screen.getByPlaceholderText(/enter your registered email/i);
        const emailRegEx=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        //Valid Input
        await user.type(emailInput,"abc.123@gmail.com");
        //Invalid Input
        //await user.type(emailInput,"abc.123gmail.com");
        expect(emailRegEx.test(emailInput.value)).toBe(true);
    })
    it("Password Format",async()=>{
        renderLogin();
        const user=userEvent.setup();
        const pwdInput=screen.getByPlaceholderText(/enter your password/i);
        const passwordRegex =/^(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*(),.?":{}|<>]).{6,}$/;
        //Valid Input
        await user.type(pwdInput,"Abc@123");
        //Invalid Input
        //await user.type(pwdInput,"abc123gmail.com");
        expect(passwordRegex.test(pwdInput.value)).toBe(true);
    })
})