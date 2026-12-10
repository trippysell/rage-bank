const accountSelect = document.querySelector('#account-type')
const accountBalance = document.querySelector('.account_balance')
const historyList = document.querySelector('.history_list')

const operationButtons = document.querySelectorAll('[data-operation]')
const operationPanel = document.querySelector('#operation-panel')
const operationTitle = document.querySelector('#operation-title')
const operationForm = document.querySelector('#operation-form')
const cancelButton = document.querySelector('#operation-cancel')

const operationAmount = document.querySelector('#operation-amount')
const operationMessage = document.querySelector('#operation-message')
let selectedOperation = null

const recipientField = document.querySelector('#recipient-field')
const recipientSelect = document.querySelector('#recipient-account')
const atm = document.querySelector('.atm')
const closeButton = document.querySelector('.atm_close')

const testAccounts = { 
    main: {
        balance: 5000,
        history: [
            {title: 'Пополнение', amount: 1000},
            { title: 'Снятие', amount: -500 },
        ],
    },
    savings: {
        balance: 12500,
        history: [],
    },
}

function renderSelectedAccount() {
    const account = testAccounts[accountSelect.value]

    if(!account){
        accountBalance.textContent = 'Баланс недоступен'
        historyList.replaceChildren()
        return
    }

    accountBalance.textContent = `₽ ${account.balance.toLocaleString('ru-RU')}`
    historyList.replaceChildren()

    if(account.history.length === 0) {
        const emptyMessage = document.createElement('li')
        emptyMessage.className = 'history_empty'
        emptyMessage.textContent = 'Операций пока нет'
        historyList.append(emptyMessage)
        return
    }

    for (const transaction of account.history) {
        const item = document.createElement('li')
        item.className = 'history_item'
        item.textContent = 
            `${transaction.title}: ₽${transaction.amount.toLocaleString('ru-RU')}`
        historyList.append(item)
    }

}

const operationTitles = {
    deposit: 'Пополнение',
    withdraw: 'Снятие',
    transfer: 'Перевод',
}

function showOperationSuccess(message) {
    operationMessage.textContent = message
    operationMessage.classList.add('operation_message_success')
    operationMessage.hidden = false 
    operationForm.hidden = true
}

operationButtons.forEach((button) => {
    button.addEventListener('click', () => {
        selectedOperation = button.dataset.operation
        recipientField.hidden = selectedOperation !== 'transfer'
        operationTitle.textContent = operationTitles[selectedOperation]
        operationMessage.hidden = true
        operationForm.reset()
        if(selectedOperation === 'transfer') {
            recipientSelect.value = accountSelect.value === 'main' ? 'savings' : 'main'
        }
        operationPanel.hidden = false
        operationMessage.classList.remove('operation_message_success')
        operationForm.hidden = false
    })
})

cancelButton.addEventListener('click', () => {
    operationForm.hidden = false 
    operationMessage.hidden = true
    operationMessage.classList.remove('operation_message_success')
    operationPanel.hidden = true
    operationForm.reset()
})

closeButton.addEventListener('click', () => {
    atm.hidden = true
})

operationForm.addEventListener('submit', (event) => {
    event.preventDefault()

    const amount = operationAmount.valueAsNumber 
    const account = testAccounts[accountSelect.value]

    if(!Number.isSafeInteger(amount) || amount <= 0) {
        operationMessage.textContent = 'Введи положительную целую сумму'
        operationMessage.hidden = false
        return
    }

    if (selectedOperation === 'transfer') { 
        const recipientId = recipientSelect.value
        const recipient = testAccounts[recipientId]

        if(recipientId === accountSelect.value) {
            operationMessage.textContent = 'Выбери другой счёт для перевода'
            operationMessage.hidden = false
            return
        }

        if(amount > account.balance) {
            operationMessage.textContent = 'На счёте недостаточно средств'
            operationMessage.hidden = false
            return
        }

        const senderName = accountSelect.options[accountSelect.selectedIndex].text
        const recipientName = recipientSelect.options[recipientSelect.selectedIndex].text

        account.balance -= amount
        recipient.balance += amount

        account.history.unshift({
            title: `Перевод на счёт «${recipientName}»`,
            amount: -amount,
        })
        recipient.history.unshift({
            title: `Перевод со счёта «${senderName}»`,
            amount,
        })
        renderSelectedAccount()
        showOperationSuccess('Перевод выполнен')
        return
    }

    if(selectedOperation === 'withdraw' && amount > account.balance) {
        operationMessage.textContent = 'На счёте недостаточно средств'
        operationMessage.hidden = false
        return
    }

    const isDeposit = selectedOperation === 'deposit'
    const transactionAmount = isDeposit ? amount : -amount

    account.balance += transactionAmount
    account.history.unshift({
        title: operationTitles[selectedOperation],
        amount: transactionAmount
    })
    renderSelectedAccount()
    showOperationSuccess( isDeposit ? 'Пополнение выполнено' : 'Снятие выполнено')
})

accountSelect.addEventListener('change', renderSelectedAccount)

renderSelectedAccount()