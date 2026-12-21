import { describe,it,expect,vi,beforeEach } from "vitest";
import { render,screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axios from "axios";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import ReviewSlice from "../../features/ReviewSlice";
import { ReviewList,RateForm } from "../Reviews";

vi.mock("axios");

const makeStore=()=>configureStore({
    reducer:{
        user:(state={user:{_id:"c1",email:"abc.123@gmail.com",role:"customer"},token:"test-token"})=>state,
        review:ReviewSlice
    }
});

const renderWith=(ui)=>render(<Provider store={makeStore()}>{ui}</Provider>);

describe("Reviews",()=>{
    beforeEach(()=>{
        vi.resetAllMocks();
    })
    it("Business Reviews Show The Average And Comments",async()=>{
        axios.get.mockResolvedValue({data:{average:4.5,count:2,reviews:[
            {_id:"r1",rating:5,comment:"Great service",verified:true,customer:{uname:"Salim"},reviewDate:"2026-12-10"},
            {_id:"r2",rating:4,comment:"Good",verified:false,customer:{uname:"Maryam"},reviewDate:"2026-12-09"},
        ]}});
        renderWith(<ReviewList businessId="b1"/>);
        expect(await screen.findByText("Great service")).toBeInTheDocument();
        expect(axios.get.mock.calls[0][0]).toMatch(/\/businesses\/b1\/reviews$/);
        expect(screen.getByText("4.5")).toBeInTheDocument();
        expect(screen.getByText("2 reviews")).toBeInTheDocument();
        expect(screen.getAllByText(/verified booking/i)).toHaveLength(1);
    })
    it("Rating Needs Stars Before It Is Sent",async()=>{
        axios.post.mockResolvedValue({data:{review:{_id:"r3",business:"b1",rating:4,comment:"Nice",customer:{uname:"Test"}}}});
        const done=vi.fn();
        renderWith(<RateForm businessId="b1" onDone={done}/>);
        const user=userEvent.setup();
        await user.click(screen.getByRole("button",{name:/send review/i}));
        expect(screen.getByText(/choose from 1 to 5 stars/i)).toBeInTheDocument();
        expect(axios.post).not.toHaveBeenCalled();
        await user.click(screen.getByRole("radio",{name:"4 stars"}));
        await user.type(screen.getByPlaceholderText(/tell others/i),"Nice");
        await user.click(screen.getByRole("button",{name:/send review/i}));
        expect(axios.post.mock.calls[0][0]).toMatch(/\/reviews$/);
        expect(axios.post.mock.calls[0][1]).toEqual({business:"b1",rating:4,comment:"Nice"});
        expect(done).toHaveBeenCalled();
    })
})
