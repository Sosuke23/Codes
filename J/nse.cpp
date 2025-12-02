#include <bits/stdc++.h>

int main() {
    int n;
    std::cin >> n;
    std::vector<int> arr(n);
    for (auto &x : arr) {
        std::cin >> x;
    }

    std::stack<int> st;
    for (int i = 0; i < n; i++) {
        while (!st.empty() and st.top() >= arr[i]) {
            st.pop();
        }
        if (st.empty()) {
            std::cout << "_" << " ";
        } else {
            std::cout << st.top() << " ";
        }
        st.push(arr[i]);
    }
    std::cout << '\n';
}

/*
Test Cases:

Input 1:
6
1 6 4 10 2 5

Output 1:
_ 1 1 4 1 2

Input 2:
5
1 3 0 2 5

Output 2:
_ 1 _ 0 2

Input 3:
8
1 3 4 2 5 3 4 2

Output 3:   
_ 1 3 1 2 2 3 1 

*/

