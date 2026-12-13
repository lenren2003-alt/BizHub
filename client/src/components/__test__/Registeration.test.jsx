import { describe,it,expect } from "vitest";
import { render,screen } from "@testing-library/react";
import Registration from "../Registration";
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

describe("Registration Data",()=>{
    const renderRegistration=()=>{
        render(
            <Provider store={store}>
                <BrowserRouter>
                    <Registration/>
                </BrowserRouter>
            </Provider>
        )
    }
    it("Email Format",async()=>{
        renderRegistration();
        const user=userEvent.setup();
        const emailInput=screen.getByPlaceholderText(/enter your email/i);
        const emailRegEx=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        //Valid Input
        await user.type(emailInput,"abc.123@gmail.com");
        //Invalid Input
        //await user.type(emailInput,"abc.123gmail.com");
        expect(emailRegEx.test(emailInput.value)).toBe(true);
    })
    it("Phone Format",async()=>{
        renderRegistration();
        const user=userEvent.setup();
        const phoneInput=screen.getByPlaceholderText(/enter your phone number/i);
        const phoneRegEx=/^(\+968\s?)?[279]\d{7}$/;
        //Valid Input
        await user.type(phoneInput,"91234567");
        //Invalid Input
        //await user.type(phoneInput,"12345678");
        expect(phoneRegEx.test(phoneInput.value)).toBe(true);
    })
})